import { ListTodo } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function TasksPage() {
  return (
    <PhasePlaceholder
      description="ติดตามงานค้างและรายการงานตาม scope ของผู้ใช้งาน"
      icon={ListTodo}
      title="ติดตามงานค้าง"
    />
  );
}
