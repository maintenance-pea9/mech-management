import { FileEdit } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function DocumentsPage() {
  return (
    <PhasePlaceholder
      description="พื้นที่จัดหน้าและสร้างเอกสารจากข้อมูลงาน"
      icon={FileEdit}
      title="จัดหน้าและสร้างเอกสาร"
    />
  );
}
