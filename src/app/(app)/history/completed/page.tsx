import { CheckCheck } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function CompletedHistoryPage() {
  return (
    <PhasePlaceholder
      description="ทะเบียนประวัติงานที่ปิดแล้ว"
      icon={CheckCheck}
      title="รายการงานเสร็จ"
    />
  );
}
