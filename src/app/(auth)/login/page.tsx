import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parse } from "csv-parse/sync";
import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

type AccountPasswordRow = {
  Password?: string;
};

async function getDemoAccounts() {
  if (process.env.NODE_ENV === "production") {
    return [];
  }

  return getDb().user.findMany({
    where: { active: true },
    orderBy: [{ role: "asc" }, { department: "asc" }, { employeeId: "asc" }],
    distinct: ["role", "department"],
    take: 8,
    select: {
      employeeId: true,
      email: true,
      fullName: true,
      role: true,
      department: true,
    },
  });
}

function getDemoPassword() {
  if (process.env.NODE_ENV === "production") {
    return "";
  }

  try {
    const csv = readFileSync(
      join(
        process.cwd(),
        "database from google sheet (use with appsheet)",
        "Account - Account.csv",
      ),
      "utf8",
    );
    const rows = parse(csv, {
      bom: true,
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as AccountPasswordRow[];

    return rows[0]?.Password ?? "";
  } catch {
    return "";
  }
}

export default async function LoginPage() {
  const currentUser = await getSessionUser();

  if (currentUser) {
    redirect("/dashboard");
  }

  const demoAccounts = await getDemoAccounts();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="grid min-h-screen lg:grid-cols-[3fr_2fr]">
        <section className="flex min-h-[42vh] flex-col justify-between bg-gradient-to-br from-[#0B2545] via-[#13315C] to-[#1E5AA8] px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white text-lg font-bold text-[#0B2545]">
              PEA
            </div>
            <div>
              <p className="text-sm text-blue-100">การไฟฟ้าส่วนภูมิภาค</p>
              <p className="font-semibold">กองบริหารจัดการงานเครื่องกล</p>
            </div>
          </div>

          <div className="max-w-2xl pb-4">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-100">
              Mechanical Work Management
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
              ระบบบริหารจัดการงานเครื่องกล
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-blue-50">
              ติดตามงานซ่อมบำรุง งานค้าง และสิทธิ์การใช้งานตามบทบาทของแต่ละแผนก
            </p>
          </div>
        </section>

        <section className="flex items-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8">
              <p className="text-sm font-medium text-[#1E5AA8]">เข้าสู่ระบบ</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">
                ยินดีต้อนรับ
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                ใช้อีเมล PEA หรือรหัสพนักงานเพื่อเข้าสู่ระบบ
              </p>
            </div>
            <LoginForm
              demoAccounts={demoAccounts}
              demoPassword={getDemoPassword()}
              showDemoAccounts={demoAccounts.length > 0}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
