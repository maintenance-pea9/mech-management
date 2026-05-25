import { BadgeCheck } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";
import { requirePathAccess } from "@/lib/auth";

export default async function ApprovalsPage() {
  await requirePathAccess("/approvals");

  return (
    <PhasePlaceholder
      description="รายการงานที่รอผู้บริหารอนุมัติปิดงานหรือยกเลิกเลขงาน"
      icon={BadgeCheck}
      title="งานรออนุมัติ"
    />
  );
}
