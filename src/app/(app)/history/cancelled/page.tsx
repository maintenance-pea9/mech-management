import { XCircle } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function CancelledHistoryPage() {
  return (
    <PhasePlaceholder
      description="ทะเบียนประวัติงานที่ยกเลิกเลขงาน"
      icon={XCircle}
      title="รายการงานยกเลิก"
    />
  );
}
