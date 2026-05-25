import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

import { getDb } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const sessionUserSelect = {
  id: true,
  authUserId: true,
  employeeId: true,
  email: true,
  role: true,
  department: true,
  fullName: true,
  position: true,
  affiliation: true,
  avatarUrl: true,
  active: true,
} satisfies Prisma.UserSelect;

export type SessionUser = Prisma.UserGetPayload<{
  select: typeof sessionUserSelect;
}>;

export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const authUserId = data?.claims.sub;

  if (error || !authUserId) {
    return null;
  }

  const user = await getDb().user.findUnique({
    where: { authUserId },
    select: sessionUserSelect,
  });

  if (!user?.active) {
    return null;
  }

  return user;
}

export async function requireSessionUser() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}
