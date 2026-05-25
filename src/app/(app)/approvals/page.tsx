import { BadgeCheck } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function ApprovalsPage() {
  return (
    <PhasePlaceholder
      description="รายการงานที่รอผู้บริหารอนุมัติปิดงานหรือยกเลิกเลขงาน"
      icon={BadgeCheck}
      title="งานรออนุมัติ"
    />
  );
}
