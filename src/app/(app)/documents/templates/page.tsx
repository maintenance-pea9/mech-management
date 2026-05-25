import { LayoutTemplate } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function DocumentTemplatesPage() {
  return (
    <PhasePlaceholder
      description="คลังเทมเพลตเอกสารราชการของระบบ"
      icon={LayoutTemplate}
      title="คลังเทมเพลต"
    />
  );
}
