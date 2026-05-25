import {
  ClipboardCheck,
  Clock3,
  PackageSearch,
  ShieldCheck,
  Wrench,
} from "lucide-react";

import { AgingCell } from "@/components/shared/aging-cell";
import { MetricCard } from "@/components/shared/metric-card";
import { PageHeader } from "@/components/shared/page-header";
import { StageBadge } from "@/components/shared/stage-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { requireSessionUser } from "@/lib/auth";
import { getDepartmentLabel, getRoleLabel } from "@/lib/enums";
import { formatThaiDate } from "@/lib/format-thai";

export const dynamic = "force-dynamic";

const metricCards = [
  {
    label: "ตรวจสอบรายละเอียด",
    value: 0,
    deltaLabel: "รอข้อมูลหลังนำเข้างานจริง",
    icon: ClipboardCheck,
    toneClassName: "bg-stage-review/10 text-stage-review",
  },
  {
    label: "จัดหาอะไหล่",
    value: 0,
    deltaLabel: "ยังไม่มีรายการเบิก",
    icon: PackageSearch,
    toneClassName: "bg-stage-sourcing/10 text-stage-sourcing",
  },
  {
    label: "รอดำเนินการ",
    value: 0,
    deltaLabel: "ยังไม่มีงานค้าง",
    icon: Clock3,
    toneClassName: "bg-stage-waiting/10 text-stage-waiting",
  },
  {
    label: "ระหว่างดำเนินการ",
    value: 0,
    deltaLabel: "พร้อมแสดงตามสิทธิ์",
    icon: Wrench,
    toneClassName: "bg-stage-progress/10 text-stage-progress",
  },
  {
    label: "ปิดงาน",
    value: 0,
    deltaLabel: "รอข้อมูลประวัติ",
    icon: ShieldCheck,
    toneClassName: "bg-stage-closing/10 text-stage-closing",
  },
] as const;

const departments = ["PSK1", "PSK2", "PSC", "PTC", "PPJ"] as const;

export default async function DashboardPage() {
  const user = await requireSessionUser();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description={`ข้อมูลตามสิทธิ์ ${getRoleLabel(user.role)} · ${getDepartmentLabel(user.department)}`}
        title="แดชบอร์ด"
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {metricCards.map((card) => (
          <MetricCard key={card.label} {...card} />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="border border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>สรุปงานตามแผนก</CardTitle>
            <CardDescription>
              {formatThaiDate(new Date("2026-05-25T00:00:00.000Z"))}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-xs font-medium text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-3">แผนก</th>
                    <th className="px-3 py-3 text-right">งานเข้า</th>
                    <th className="px-3 py-3 text-right">งานเสร็จ</th>
                    <th className="px-3 py-3 text-center">ค้าง &lt;3ด.</th>
                    <th className="px-3 py-3 text-center">3-6ด.</th>
                    <th className="px-3 py-3 text-center">6-12ด.</th>
                    <th className="px-3 py-3 text-center">&gt;1ปี</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((department) => (
                    <tr
                      className="border-b border-slate-100 last:border-0"
                      key={department}
                    >
                      <td className="px-3 py-3 font-medium">
                        {getDepartmentLabel(department)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">0</td>
                      <td className="px-3 py-3 text-right tabular-nums">0</td>
                      <td className="px-3 py-3 text-center">
                        <AgingCell months={0} />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <AgingCell months={4} />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <AgingCell months={8} />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <AgingCell months={13} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>สถานะระบบ</CardTitle>
            <CardDescription>สถานะงานที่ใช้ในระบบ</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status="IN_PROGRESS" />
              <StatusBadge status="PENDING_APPROVAL_CLOSE" />
              <StatusBadge status="PENDING_APPROVAL_CANCEL" />
            </div>
            <Separator />
            <div className="flex flex-wrap gap-2">
              <StageBadge stage="REVIEW" />
              <StageBadge stage="SOURCING" />
              <StageBadge stage="WAITING" />
              <StageBadge stage="CLOSING" />
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
