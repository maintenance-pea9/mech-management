import { FilePlus2 } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";
import { requirePathAccess } from "@/lib/auth";

export default async function NewTaskPage() {
  await requirePathAccess("/tasks/new");

  return (
    <PhasePlaceholder
      description="ลงทะเบียนเลขงานใหม่พร้อมข้อมูลรับงานจากระบบสารบรรณ"
      icon={FilePlus2}
      title="ลงทะเบียนงานใหม่"
    />
  );
}
