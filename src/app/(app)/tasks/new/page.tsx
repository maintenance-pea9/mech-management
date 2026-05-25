import { FilePlus2 } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function NewTaskPage() {
  return (
    <PhasePlaceholder
      description="ลงทะเบียนเลขงานใหม่พร้อมข้อมูลรับงานจากระบบสารบรรณ"
      icon={FilePlus2}
      title="ลงทะเบียนงานใหม่"
    />
  );
}
