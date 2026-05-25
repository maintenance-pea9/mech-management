import type { LucideIcon } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export function PhasePlaceholder({
  description,
  icon,
  title,
}: {
  description: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader description={description} title={title} />
      <EmptyState
        description="ยังไม่มีข้อมูลสำหรับหน้านี้"
        icon={icon}
        title="ไม่มีข้อมูล"
      />
    </div>
  );
}
