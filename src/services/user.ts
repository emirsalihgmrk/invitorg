import { cache } from "react";

import { getUserByEmail } from "@/dal/user/queries";
import type { User } from "@/schemas/user";
import { getCurrentUserService } from "@/services/auth";

// ── Reads ──

// Finds an account by its email (a host adding staff); guests get null.
export const getUserByEmailService = cache(async (email: string): Promise<User | null> => {
  const user = await getCurrentUserService();
  if (!user) return null;
  return (await getUserByEmail(email)) ?? null;
});
