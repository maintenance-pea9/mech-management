import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

import { access } from "@/lib/access";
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
  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser();
  const authUserId = authUser?.id;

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

export async function requirePathAccess(pathname: string) {
  const user = await requireSessionUser();

  if (!access.canAccessPath(user, pathname)) {
    redirect(`/forbidden?from=${encodeURIComponent(pathname)}`);
  }

  return user;
}

export async function requireRole(role: SessionUser["role"]) {
  const user = await requireSessionUser();

  if (user.role !== role) {
    redirect("/forbidden");
  }

  return user;
}
