"use server";

import { toActionFailure } from "@/lib/action";
import type { ActionResult } from "@/lib/action";
import type { CheckInInput, CheckInOutcome } from "@/schemas/ticket";
import { checkInTicketService } from "@/services/ticket";

export async function checkInTicketAction(
  eventId: string,
  input: CheckInInput,
): Promise<ActionResult<CheckInOutcome>> {
  try {
    const outcome = await checkInTicketService(eventId, input);
    return { ok: true, data: outcome };
  } catch (error) {
    return toActionFailure(error);
  }
}
