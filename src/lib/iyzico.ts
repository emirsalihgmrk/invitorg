import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { env } from "@/env";
import { randomToken } from "@/lib/tokens";

// A thin client for the iyzico Checkout Form (hosted payment page). The official
// SDK is callback-based and signs with the older PKI scheme, so requests are
// signed here with IYZWSv2: docs.iyzico.com → Authentication → HMACSHA256.

interface CheckoutFormInput {
  // Our order id; sent as both conversationId and basketId.
  orderId: string;
  // In kuruş, like every amount in this file.
  amount: number;
  items: CheckoutFormItem[];
  buyer: CheckoutFormBuyer;
  callbackUrl: string;
}

// The account is a marketplace: each item names the sub-merchant it pays and
// that sub-merchant's share of the amount.
interface CheckoutFormItem {
  id: string;
  name: string;
  amount: number;
  subMerchantKey: string;
  subMerchantAmount: number;
}

interface CheckoutFormBuyer {
  id: string;
  name: string;
  email: string;
  ip: string;
}

interface CheckoutForm {
  token: string;
  paymentPageUrl: string;
}

interface CheckoutFormResult {
  // SUCCESS or FAILURE once the guest has finished on the payment page; null
  // when iyzico answers without one (an unfinished, expired or unknown form).
  paymentStatus: string | null;
  // 1 approved, 0 in review, -1 rejected.
  fraudStatus: number | null;
  paymentId: string | null;
  basketId: string | null;
  paidAmount: number | null;
  currency: string | null;
  raw: unknown;
}

const responseSchema = z.object({
  status: z.enum(["success", "failure"]),
  errorCode: z.string().optional(),
  errorMessage: z.string().optional(),
});

// The only failures that tell us a checkout form has no payment, seen in the
// sandbox: 5122 for a form not paid (yet), at any age; 5124 for a token iyzico
// does not know. Every other failure (bad signature, API keys, system error,
// rate limit) says nothing about the payment.
const NO_PAYMENT_ERROR_CODES = ["5122", "5124"];

const checkoutFormSchema = z.object({ token: z.string(), paymentPageUrl: z.url() });

const checkoutFormResultSchema = z.object({
  paymentStatus: z.string(),
  fraudStatus: z.number().optional(),
  paymentId: z.string().optional(),
  basketId: z.string().optional(),
  paidPrice: z.number().optional(),
  currency: z.string().optional(),
});

const checkoutWebhookSchema = z.object({
  iyziEventType: z.string(),
  iyziPaymentId: z.union([z.string(), z.number()]),
  token: z.string(),
  paymentConversationId: z.string(),
  status: z.string(),
});

// iyzico takes decimal lira: 15000 kuruş → "150.00".
function toPrice(amount: number): string {
  return (amount / 100).toFixed(2);
}

async function post(path: string, body: Record<string, unknown>): Promise<unknown> {
  const json = JSON.stringify({ locale: "tr", ...body });
  const randomKey = `${Date.now()}${randomToken(8)}`;
  const signature = createHmac("sha256", env.IYZICO_SECRET_KEY)
    .update(randomKey + path + json)
    .digest("hex");
  const authorization = Buffer.from(
    `apiKey:${env.IYZICO_API_KEY}&randomKey:${randomKey}&signature:${signature}`,
  ).toString("base64");

  const response = await fetch(`${env.IYZICO_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `IYZWSv2 ${authorization}`,
      "x-iyzi-rnd": randomKey,
    },
    body: json,
    cache: "no-store",
  });
  return response.json();
}

function assertSuccess(path: string, data: unknown): void {
  const { status, errorCode, errorMessage } = responseSchema.parse(data);
  if (status !== "success") {
    throw new Error(`iyzico ${path} failed: ${errorCode ?? "?"} ${errorMessage ?? ""}`);
  }
}

export async function initializeCheckoutForm(input: CheckoutFormInput): Promise<CheckoutForm> {
  const path = "/payment/iyzipos/checkoutform/initialize/auth/ecom";
  const [name, ...rest] = input.buyer.name.trim().split(/\s+/);
  const firstName = name || "Misafir";
  // We collect no national id or address (KVKK data minimisation), but iyzico
  // requires them, so the sandbox gets placeholders.
  const address = { contactName: firstName, city: "Istanbul", country: "Turkey", address: "-" };

  const data = await post(path, {
    conversationId: input.orderId,
    basketId: input.orderId,
    price: toPrice(input.amount),
    paidPrice: toPrice(input.amount),
    currency: "TRY",
    paymentGroup: "PRODUCT",
    enabledInstallments: [1],
    callbackUrl: input.callbackUrl,
    buyer: {
      id: input.buyer.id,
      name: firstName,
      surname: rest.join(" ") || firstName,
      email: input.buyer.email,
      identityNumber: "11111111111",
      registrationAddress: address.address,
      city: address.city,
      country: address.country,
      ip: input.buyer.ip,
    },
    billingAddress: address,
    basketItems: input.items.map((item) => ({
      id: item.id,
      name: item.name,
      category1: "Etkinlik bileti",
      itemType: "VIRTUAL",
      price: toPrice(item.amount),
      subMerchantKey: item.subMerchantKey,
      subMerchantPrice: toPrice(item.subMerchantAmount),
    })),
  });
  assertSuccess(path, data);
  return checkoutFormSchema.parse(data);
}

export async function retrieveCheckoutForm(token: string): Promise<CheckoutFormResult> {
  const path = "/payment/iyzipos/checkoutform/auth/ecom/detail";
  const data = await post(path, { token });
  // A declined card is still a result (status "failure" with a paymentStatus),
  // and so is a failure that says the form has no payment. Any other failure is
  // an error, so a payment is never closed on an answer that proves nothing.
  const result = checkoutFormResultSchema.safeParse(data);
  if (!result.success) {
    const response = responseSchema.safeParse(data).data;
    if (
      response?.status === "failure" &&
      NO_PAYMENT_ERROR_CODES.includes(response.errorCode ?? "")
    ) {
      return {
        paymentStatus: null,
        fraudStatus: null,
        paymentId: null,
        basketId: null,
        paidAmount: null,
        currency: null,
        raw: data,
      };
    }
    assertSuccess(path, data);
    throw result.error;
  }
  const { paymentStatus, fraudStatus, paymentId, basketId, paidPrice, currency } = result.data;
  return {
    paymentStatus,
    fraudStatus: fraudStatus ?? null,
    paymentId: paymentId ?? null,
    basketId: basketId ?? null,
    paidAmount: paidPrice === undefined ? null : Math.round(paidPrice * 100),
    currency: currency ?? null,
    raw: data,
  };
}

// Same-day cancellation: the charge never reaches the card statement.
export async function cancelPayment(paymentId: string): Promise<void> {
  const path = "/payment/cancel";
  assertSuccess(path, await post(path, { paymentId }));
}

// Works after the bank's end of day too, when cancelPayment no longer does, but
// shows on the card statement as a charge and a refund. V2 refunds the payment
// as a whole, not per basket item.
export async function refundPayment(paymentId: string, amount: number): Promise<void> {
  const path = "/v2/payment/refund";
  assertSuccess(path, await post(path, { paymentId, price: toPrice(amount), currency: "TRY" }));
}

// Returns the checkout token of a correctly signed Checkout Form webhook, or
// null. Signature: docs.iyzico.com → Advanced → Webhook (X-IYZ-SIGNATURE-V3).
export function verifyCheckoutWebhook(body: unknown, signature: string | null): string | null {
  const payload = checkoutWebhookSchema.safeParse(body);
  if (!payload.success || !signature) return null;

  const { iyziEventType, iyziPaymentId, token, paymentConversationId, status } = payload.data;
  const expected = createHmac("sha256", env.IYZICO_SECRET_KEY)
    .update(
      `${env.IYZICO_SECRET_KEY}${iyziEventType}${iyziPaymentId}${token}${paymentConversationId}${status}`,
    )
    .digest();
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? token : null;
}
