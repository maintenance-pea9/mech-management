import { signOutAction } from "@/app/(auth)/login/actions";
import { requireSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const roleLabels = {
  ADMIN: "ผู้ดูแลระบบ",
  SUPERVISOR: "ผู้บริหาร/ผู้อนุมัติ",
  TECHNICIAN: "ช่างผู้ปฏิบัติงาน",
} as const;

const departmentLabels = {
  PSK1: "ผซก.1",
  PSK2: "ผซก.2",
  PSC: "ผซค.",
  PTC: "ผทค.",
  PPJ: "ผพจ.",
  PJS: "ผจส.",
  KBC: "กบค.",
} as const;

export default async function DashboardPage() {
  const user = await requireSessionUser();

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8 text-slate-950 sm:px-10">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#1E5AA8]">
              Phase 1 Auth Foundation
            </p>
            <h1 className="mt-2 text-3xl font-semibold">
              ระบบบริหารจัดการงานเครื่องกล
            </h1>
          </div>
          <form action={signOutAction}>
            <button className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-100">
              ออกจากระบบ
            </button>
          </form>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">ผู้ใช้งาน</p>
            <p className="mt-2 text-xl font-semibold">{user.fullName}</p>
            <p className="mt-1 text-sm text-slate-500">{user.position}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">บทบาท</p>
            <p className="mt-2 text-xl font-semibold">
              {roleLabels[user.role]}
            </p>
            <p className="mt-1 font-mono text-sm text-slate-500">{user.role}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">แผนก</p>
            <p className="mt-2 text-xl font-semibold">
              {departmentLabels[user.department]}
            </p>
            <p className="mt-1 font-mono text-sm text-slate-500">
              {user.employeeId}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50 p-5 text-sm leading-7 text-blue-950">
          เข้าสู่ระบบผ่าน Supabase Auth สำเร็จ และระบบสามารถเชื่อม session กับ
          public.User เพื่ออ่าน role และ department ได้แล้ว
        </div>
      </section>
    </main>
  );
}
