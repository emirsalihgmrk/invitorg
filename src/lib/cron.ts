import "server-only";

import { timingSafeEqual } from "node:crypto";

import { env } from "@/env";

// Whether the request carries the cron secret, compared in constant time.
export function isCronRequest(request: Request): boolean {
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
