const setupItems = [
  "Next.js 14 App Router",
  "TypeScript strict",
  "Tailwind CSS",
  "shadcn/ui baseline",
  "Prisma 7 schema shell",
  "Supabase env template",
] as const;

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center gap-10 px-6 py-16 sm:px-10">
        <div className="max-w-3xl">
          <p className="text-sm font-medium text-amber-300">Phase 0 Setup</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">
            ระบบบริหารจัดการงานเครื่องกล
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
            โครงโปรเจกต์เริ่มต้นพร้อมสำหรับการพัฒนา Phase 1:
            โครง Next.js, Tailwind, shadcn/ui และ Prisma ถูกเตรียมไว้ตามสเปก
            โดยยังไม่สร้างโมเดลธุรกิจหรือระบบล็อกอินในเฟสนี้
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {setupItems.map((item) => (
            <div
              className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-200"
              key={item}
            >
              {item}
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-amber-300/30 bg-amber-300/10 p-5 text-sm leading-7 text-amber-50">
          <p className="font-medium text-amber-200">สถานะปัจจุบัน</p>
          <p className="mt-2">
            หน้านี้ใช้ยืนยันว่าแอปเริ่มต้น render ได้แล้ว ขั้นตอนถัดไปคือ
            ตรวจสอบ build, lint, Prisma validate และการเชื่อมต่อ Supabase
            ก่อนอัปเดต PROGRESS.md ว่า Phase 0 เสร็จสมบูรณ์
          </p>
        </div>
      </section>
    </main>
  );
}
