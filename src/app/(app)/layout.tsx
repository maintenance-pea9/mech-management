import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { requireSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireSessionUser();

  return <AppShell user={user}>{children}</AppShell>;
}
