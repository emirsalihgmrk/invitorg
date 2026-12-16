import { eq } from "drizzle-orm";

import { db } from "@/db";
import { userTable } from "@/db/schema";
import type { User } from "@/schemas/user";

export async function getUserByEmail(email: string): Promise<User | undefined> {
  return db.query.userTable.findFirst({
    columns: { id: true, name: true, email: true, role: true },
    where: eq(userTable.email, email),
  });
}
