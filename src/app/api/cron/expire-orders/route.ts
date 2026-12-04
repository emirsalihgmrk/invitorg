import { isCronRequest } from "@/lib/cron";
import { expireOrdersService } from "@/services/order";

// Scheduled in vercel.json. Reading the request headers also keeps this route
// from being prerendered.
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });

  await expireOrdersService();
  return new Response(null, { status: 200 });
}
