# Payment Flow

How a guest goes from picking tickets to a paid order, and what happens on every path that is not
the happy one. The code lives in `src/services/order.ts` unless a section says otherwise; layer
rules are in [`backend.md`](../architecture/backend.md).

---

## 1. The two records

A purchase is made of two kinds of rows, and their statuses change **independently**.

- **Order (`orders`)**: the seats. A `pending` order _is_ the temporary hold on them, valid until
  `expiresAt` (`ORDER_HOLD_MINUTES` = 10 after it was placed). One per checkout.
- **Payment (`payments`)**: one checkout attempt at iyzico. Every click on "Öde" opens a new
  payment page and adds a new row (`providerRef` = the checkout token), so an order can have
  several payments.

| Order status | Meaning                                            | Final |
| ------------ | -------------------------------------------------- | ----- |
| `pending`    | Seats held until `expiresAt`                       | no    |
| `paid`       | Seats belong to the guest                          | no    |
| `expired`    | Hold ran out, seats free again                     | yes   |
| `cancelled`  | Guest cancelled, or replaced it with a new order   | yes   |
| `refunded`   | Reserved for refunding a paid order (not used yet) | yes   |

Allowed changes are in `ORDER_STATUS_TRANSITIONS` (`src/constants/order.ts`):
`pending → paid | expired | cancelled`, `paid → refunded`.

| Payment status | Meaning                                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pending`      | Page opened, result not known to us yet. Stays so for good when the page was abandoned, or when nothing could settle it (§3) |
| `succeeded`    | iyzico took the money                                                                                                        |
| `failed`       | The card was declined; no money was taken                                                                                    |
| `refunded`     | Money was taken and given back (cancelled or refunded at iyzico)                                                             |

**A payment's status never changes its order by itself.** A failed payment leaves the order
`pending`, so the guest can try again while the hold lasts. The order changes in only four places:

| Change                | Where                                                                      |
| --------------------- | -------------------------------------------------------------------------- |
| `pending → paid`      | `markOrderPaid`, from `confirmPaymentService` or `confirmFreeOrderService` |
| `pending → cancelled` | `cancelOrderService`; `placeOrderService` (replaces the previous hold)     |
| `pending → expired`   | `expireOrdersService` (the cron job)                                       |

### Two clocks

- **Our hold:** 10 minutes from the order.
- **iyzico's payment page:** payable for about 30 minutes after it opens. iyzico knows nothing of
  our hold, so a guest can still pay after the hold is over. That payment is then given back
  (§5).

### Expired before the cron runs

A `pending` order past `expiresAt` holds nothing, even while the database still says `pending`.
`isOrderHoldExpired` (`src/constants/order.ts`) is the rule, `getOrderItems` applies it in SQL for
seat counts, and `getOrderService` reports such an order as `expired`. **Correctness never depends
on the cron job**; it only makes the stored status match.

---

## 2. Happy path

```mermaid
sequenceDiagram
    actor Guest
    participant App as Invitorg
    participant DB as Postgres
    participant Iyz as iyzico

    Guest->>App: pick tickets (placeOrderAction)
    App->>DB: lock ticket types, check quota, insert pending order (hold)
    App-->>Guest: /orders/[orderId], countdown
    Guest->>App: "Öde" (startPaymentAction)
    App->>Iyz: initialize checkout form
    App->>DB: insert pending payment (token)
    App-->>Guest: redirect to iyzico payment page
    Guest->>Iyz: card details, pay
    Iyz-->>Guest: form POST to /api/payments/iyzico/callback
    Guest->>App: callback (token)
    App->>Iyz: retrieve checkout form result
    App->>DB: payment → succeeded, order → paid, tickets issued (one transaction)
    App-->>Guest: 303 to /orders/[orderId], "Siparişiniz onaylandı"
    App->>Guest: tickets email with QR codes (after the response)
    Iyz->>App: webhook (same token), finds it already settled
```

### 2.1 Place the order: `placeOrderService`

1. Requires a signed-in user; validates the items (`placeOrderSchema`: at least one, no duplicate
   ticket type, at most `MAX_SEATS_PER_ORDER` = 10 seats).
2. The event must be on sale (`isEventOnSale`: `published` and not started) and every ticket type
   must belong to it.
3. In one transaction:
   - Locks the ticket type rows (`lockTicketTypes`, `SELECT … FOR UPDATE`, in id order so two
     checkouts never deadlock).
   - Cancels the guest's previous `pending` order for this event: **one hold per guest and event**.
   - Counts seats held by paid orders and live holds (`getOrderItems`) and rejects a quantity over
     what is left.
   - Inserts the order (`total` and `expiresAt` computed by the server, prices copied into
     `order_items.unitPrice`).

### 2.2 Start a payment: `startPaymentService`

- The order must be the user's own and still `pending` (`assertPendingOrder`).
- Free orders (`total = 0`) are refused here; they use `confirmFreeOrderService` (§2.5).
- At least `MIN_PAYMENT_MINUTES` = 2 must be left on the hold; otherwise the payment would likely
  finish after it and be given back.
- Initializes an iyzico Checkout Form (`src/lib/iyzico.ts`): amounts in kuruş are sent as lira,
  zero-priced items are left out of the basket, and each item names the host's sub-merchant
  (`IYZICO_SUB_MERCHANT_KEY` for now) and its share (`getHostShare`, commission currently 0).
- Inserts a `pending` payment with the token and returns the payment page URL.

### 2.3 The result arrives: callback and webhook

Two channels carry the token back, and **both** call `confirmPaymentService(token)`:

- **Callback** (`src/app/api/payments/iyzico/callback/route.ts`): the guest's browser, sent back
  by iyzico with a form POST. It answers `303` to `/orders/[orderId]` (or `/` for an unknown
  token), so the browser follows with a GET that carries the session cookie this cross-site POST
  did not.
- **Webhook** (`src/app/api/webhooks/iyzico/route.ts`): iyzico's server, independent of the
  browser, sent for declined payments too. The `X-IYZ-SIGNATURE-V3` header is checked
  (`verifyCheckoutWebhook`); a bad signature gets `401`. When iyzico could not be reached for the
  result (`isSettled: false`), or on any other error, it answers `500`, and iyzico sends it again
  every 15 minutes, at most 3 times. An unknown token answers `200`, so it is not sent again.

Neither request is trusted for the result: the service always asks iyzico itself.

### 2.4 Settle the payment: `confirmPaymentService`

1. Unknown token → `null`. Payment already `succeeded` or `refunded` → nothing to do. A `failed`
   payment **is** checked again: the guest may retry on the same iyzico page (tested in the
   sandbox: after a decline the page stays open, sends no callback, and the token then answers
   `FAILURE` until a second card succeeds, after which it answers `SUCCESS`).
2. Ask iyzico (`retrieveCheckoutForm`). The result says whether the attempt is settled
   (`PaymentConfirmation.isSettled`), which the webhook turns into its status code:

   | iyzico answers                                                                                                                            | Result                                                  | Settled |
   | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------- |
   | Could not be reached, or any other failure (network, malformed response, `1000` bad signature, `1001` API keys, system error, rate limit) | Nothing changes; the error is logged                    | no      |
   | No payment (`5122`, or `5124` unknown token)                                                                                              | Nothing changes; the guest has not finished on the page | no      |
   | `FAILURE`                                                                                                                                 | Payment → `failed`                                      | yes     |
   | `SUCCESS`                                                                                                                                 | Continue below                                          | yes     |

   Only `5122` and `5124` are taken to mean "no payment" (`NO_PAYMENT_ERROR_CODES`,
   `src/lib/iyzico.ts`). In the sandbox, an unpaid form answers `5122` ("Gönderilen tokena ait ödeme
   bilgisi bulunamadı") from the moment it opens until at least 50 minutes later, never `5124`, and a
   paid form still answers `SUCCESS` more than 2 days later. Any other failure is an error.

3. On `SUCCESS`, the payment must match the order exactly, as read from iyzico: `fraudStatus = 1`,
   `basketId` = order id, `paidAmount` = order total, currency `TRY`.
4. One transaction: payment `pending|failed → succeeded` (guarded), then `markOrderPaid`, which
   locks the ticket types like `placeOrderService`, checks that the hold is still live, moves
   the order `pending → paid` (guarded) and issues one `tickets` row per seat, each with its own
   `qrToken` (`randomToken()`). Only the confirmation that wins the guarded update issues tickets,
   so a repeated callback or webhook never issues them twice. Seats are not named yet: every
   ticket carries the buyer's name, or their email when the name is empty.
5. The confirmation that issued the tickets emails them to the buyer in `after()`
   (`sendTicketsEmailService`, `src/services/ticket.ts`): one QR code per ticket, embedded as an
   inline attachment, and a link to the order page. A failed email is logged and never fails the
   payment.
6. If the payment won but the order could not take it (step 3 mismatch, hold over, order no
   longer pending), the money is given back **after** the transaction, so a slow iyzico call never
   holds the seat locks (§5).

### 2.5 Free orders: `confirmFreeOrderService`

An order with `total = 0` never touches iyzico. "Bileti onayla" runs `markOrderPaid` directly under
the same lock and hold check, and issues and emails the tickets the same way.

---

## 3. The cleanup job, and what is left to an admin

### The cleanup job

`GET /api/cron/expire-orders` (`src/app/api/cron/expire-orders/route.ts`), scheduled in
`vercel.json`. The request must carry `Authorization: Bearer $CRON_SECRET` (`isCronRequest`,
constant-time compare), otherwise `401`. It calls `expireOrdersService`, which runs one statement:
`UPDATE orders SET status = 'expired' WHERE status = 'pending' AND expires_at <= now`.

It only makes the stored status match; seat counts never wait for it (§1). It is guarded, so a
second run, or two schedulers at once, changes nothing. Schedule: daily on the Vercel Hobby plan
(`0 3 * * *`, ±59 min); every 5 minutes (`*/5 * * * *`) once on Pro. **It never looks at
payments.**

### Payments nothing settled

Nothing checks a payment after its callback and webhook. A payment neither could settle is left to
an admin, on purpose: in the sandbox phase there are hardly any payments, both channels failing at
once is rare, and a guest who paid without getting a ticket will say so. The webhook's own retries
narrow the gap: it answers `500` while iyzico cannot be reached, so iyzico sends it again every
15 minutes, at most 3 times (docs.iyzico.com → Advanced → Webhook). Before real money, a daily
reconciliation against iyzico's reporting API replaces this (see `todo.md`).

| Case                                                                       | How it shows                                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Guest paid, but the callback and the webhook (with its retries) all failed | Payment `pending`, order `expired`; the guest says they paid and have no ticket |
| Guest retried on the same page after a decline, then both channels failed  | Payment `failed`, order `expired`; the guest says they paid                     |
| Giving the money back failed (§4)                                          | Payment `succeeded` on an order that is not `paid`, and an error in the logs    |
| Guest abandoned the payment page                                           | Payment `pending` for good; harmless, it holds nothing                          |

### Runbook: "I paid but have no ticket"

1. Find the guest's order for the event and its payments.
2. Look the order up at iyzico by its id, which is the payment's `conversationId` and `basketId`:
   in the merchant panel, or `GET /v2/reporting/payment/details?paymentConversationId=<order id>`.
   Every attempt is listed: `paymentStatus` 1 is paid, 0 is declined; `paymentRefundStatus` shows
   whether it was given back.
3. A paid attempt on an order that is not `paid` and not yet given back: cancel it in the panel on
   the day of the payment, refund it after the bank's end of day. Do not mark the order paid by
   hand: its seats may have been sold since the hold ran out.
4. Mark our payment row `refunded`.

---

## 4. Giving money back

`reversePayment`, used by `confirmPaymentService`:

1. **Cancel** (`/payment/cancel`): leaves no trace on the card statement, but works only until the
   bank's end of day.
2. If that fails, **check** whether the payment was given back after all (`isPaymentRefunded`,
   `GET /v2/reporting/payment/details`, `paymentRefundStatus = TOTALLY_REFUNDED`). A cancel can go
   through with its answer lost (a timeout), and refunding a cancelled payment would fail and
   leave it marked as still needing a refund. iyzico documents no error code for a cancel that came too late,
   so the result is read rather than guessed from the error.
3. Not given back → **refund** (`/v2/payment/refund`) for the amount iyzico reported: works after
   the end of day, but shows on the statement as a charge and a refund. Before the end of day it
   fails with `10223` (`REQUIRES_DAY_END`), so a cancel that failed for another reason on the same
   day never turns into a refund. Skipped when iyzico reported no amount.
4. Cancelled or refunded → payment `succeeded → refunded`.
5. Anything else fails → logged, and the payment **stays `succeeded`**: the money really is still
   taken. A `succeeded` payment on an order that is not `paid` occurs in no other case, so it marks
   a payment that needs a manual refund. Nothing retries it; it is left to an admin (§3).

---

## 5. Edge cases

### Seats and holds

| Case                                               | What happens                                                                                       |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Two guests take the last seat at the same time     | `lockTicketTypes` serialises them; the second one sees the seat taken and gets "… tükendi"         |
| Guest places a second order for the same event     | The first `pending` order is cancelled in the same transaction; its seats count as free            |
| Hold runs out, cron has not run yet                | Seats are free at once (`getOrderItems`); the order page shows "Süresi doldu"                      |
| Guest cancels                                      | Only a live `pending` order can be cancelled; guarded, so a concurrent payment or cancel wins once |
| Guest opens someone else's order id                | `getOrderService` returns `null`: "not found", exactly like a missing order                        |
| Malformed order id in the URL                      | `isUuid` fails → "not found", never a Postgres cast error                                          |
| Event not published, already started, or cancelled | `placeOrderService` refuses: "Bu etkinlik için bilet satışı kapalı"                                |
| Ticket type from another event sent by the client  | Refused: "Bilet türü bulunamadı"                                                                   |
| Host changes a price after guests ordered          | Not possible: ticket types are locked once the event is published (`areTicketTypesEditable`)       |

### Starting a payment

| Case                                  | What happens                                                   |
| ------------------------------------- | -------------------------------------------------------------- |
| Less than 2 minutes left on the hold  | Refused: "Ayırma süresi dolmak üzere, biletleri yeniden seçin" |
| Hold already over / order not pending | Refused with the matching message (`assertPendingOrder`)       |
| iyzico cannot initialize the form     | Internal error, nothing written; the guest can try again       |
| Guest clicks "Öde" twice              | Two payment pages, two payment rows; see "Paid twice" below    |

### Payment results

| Case                                                       | What happens                                                                                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Card declined                                              | Payment `failed`, order still `pending`; the page shows "Ödeme tamamlanamadı" and the guest can retry       |
| Guest retries on the same iyzico page after a decline      | The `failed` payment is checked again and can still become `succeeded`                                      |
| Callback and webhook arrive together                       | Both ask iyzico; the guarded update lets one settle it, the other does nothing                              |
| Guest closes the tab after paying                          | The webhook pays the order; if the webhook is also lost, it is left to an admin (§3)                        |
| iyzico errors while the callback or webhook asks           | Payment stays as it is; the webhook answers 500 and iyzico sends it again up to 3 times, then an admin (§3) |
| Guest pays after the hold ran out                          | `markOrderPaid` refuses → money given back → payment `refunded`, order `expired`                            |
| Paid twice (two tabs, or two pages for one order)          | The first payment pays the order; the second finds it no longer `pending` and is given back                 |
| Guest paid on an order they then replaced or cancelled     | The order is no longer `pending` → money given back                                                         |
| Amount, basket or currency does not match, or fraud review | Treated as a payment the order cannot take → given back                                                     |
| Webhook with a bad or missing signature                    | `401`, nothing read                                                                                         |
| Callback with an unknown token                             | Redirect to `/`                                                                                             |
| Guest opens the payment page and leaves                    | Payment stays `pending`; the order expires on its own and the seats are free at once                        |

### Giving money back

| Case                                                 | What happens                                                                                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Late payment, after the bank's end of day            | Cancel fails, the report shows it not given back → refund                                                                                                                            |
| Cancel went through but its answer was lost          | The report shows `TOTALLY_REFUNDED` → payment `refunded`, no refund attempted                                                                                                        |
| Payment already cancelled (e.g. in the iyzico panel) | The cancel answers `8514` ("Bu işlem önceden başlatıldı ve devam etmektedir"); the report shows `TOTALLY_REFUNDED` → payment `refunded`, no refund attempted (tested in the sandbox) |
| iyzico hangs                                         | Every request gives up after 10 s (`REQUEST_TIMEOUT_MS`); the callback still redirects the guest                                                                                     |

### The cleanup job

| Case                                       | What happens                                                                |
| ------------------------------------------ | --------------------------------------------------------------------------- |
| Cron expires an order while the guest pays | Both updates require `pending`; if the cron wins, the payment is given back |
| Run twice in a row                         | The second run finds nothing to do                                          |

---

## 6. Known gaps

- **A payment that nothing settled is not detected** (§3). It is left to an admin until a daily
  reconciliation against iyzico's reporting API exists.
- **Reversal that failed is not retried.** It is only logged and visible as a `succeeded` payment
  on an unpaid order. This includes a cancel that failed for a passing reason on the day of the
  payment: the refund is refused with `10223`, and nothing tries the cancel again.
- **The event's status is not checked again at payment time.** A guest holding seats can still pay
  for an event the host cancelled during the hold.
- **The order page does not show a payment in progress.** When the callback arrives but iyzico
  cannot be reached, the guest is sent back to an order that still shows the "Öde" button. Paying
  again pays the order, and the first payment, once the webhook settles it, is given back, but the
  card briefly shows two charges.
- **The refund notice on the order page** ("Tutar kartınıza yansımaz") is true for a cancel, not
  for a refund, which does show on the statement.
- **A tickets email that failed to send is not retried.** It is only logged.
- **Local development has no webhook:** iyzico cannot reach `localhost`, so only the callback
  arrives; a payment whose callback failed stays as it is.

---

## 7. Code map

| Piece                                                                  | File                                                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Statuses, transitions and hold rules                                   | `src/constants/order.ts`                                                             |
| Order and payment services                                             | `src/services/order.ts`                                                              |
| Queries and guarded writes                                             | `src/dal/order/{queries,mutations}.ts`                                               |
| Ticket issuing                                                         | `src/dal/ticket/mutations.ts`                                                        |
| Tickets email (template, QR image)                                     | `src/services/ticket.ts`, `src/emails/tickets-email.tsx`, `src/lib/qr.ts`            |
| iyzico client (checkout, cancel, refund, reporting, webhook signature) | `src/lib/iyzico.ts`                                                                  |
| Cron secret check                                                      | `src/lib/cron.ts`                                                                    |
| Callback / webhook / cron routes                                       | `src/app/api/{payments/iyzico/callback,webhooks/iyzico,cron/expire-orders}/route.ts` |
| Server actions                                                         | `src/actions/order.ts`                                                               |
| Order page (with its tickets)                                          | `src/app/orders/[orderId]/`                                                          |
| Tickets page, ticket reads                                             | `src/app/tickets/`, `src/services/ticket.ts`, `src/dal/ticket/queries.ts`            |
| Schedule                                                               | `vercel.json`                                                                        |
