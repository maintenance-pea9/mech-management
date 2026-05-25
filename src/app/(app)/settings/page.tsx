import { Settings } from "lucide-react";

import { PhasePlaceholder } from "@/components/shared/phase-placeholder";

export default function SettingsPage() {
  return (
    <PhasePlaceholder
      description="โปรไฟล์ผู้ใช้และการตั้งค่าพื้นฐาน"
      icon={Settings}
      title="ตั้งค่า"
    />
  );
}
