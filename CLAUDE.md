# ระบบบริหารจัดการงานเครื่องกล (Mechanical Work Management System)
## Build Specification สำหรับ Claude Code — กองบริหารจัดการงานเครื่องกล (กบค.) การไฟฟ้าส่วนภูมิภาค (PEA)

> เอกสารนี้คือ spec **ฉบับสมบูรณ์ self-contained** ของโปรเจกต์ ใช้สั่ง Claude Code สร้างระบบเต็มรูปแบบ — มีทุกอย่างที่จำเป็นในไฟล์เดียว (tech stack, schema, RBAC, business logic, ทุกหน้าจอ, build order)
> **อ่านทั้งหมดก่อนเริ่ม** แล้วทำตาม Build Order (§12) ทีละ phase — อย่าสร้างทุกอย่างพร้อมกัน
> ไฟล์ migration (§14) จำเป็นเฉพาะตอน Phase 10 (import ข้อมูลจริง) เท่านั้น

---

## 0. วิธีทำงานกับ spec นี้ (สำหรับ Claude Code)

- ทำตาม **Build Order** ทีละ phase หยุดให้ผู้ใช้ verify เมื่อจบแต่ละ phase
- ทุก phase ต้อง build ผ่าน (`npm run build`) และ lint ผ่านก่อนไป phase ถัดไป
- เขียน TypeScript strict (ห้าม `any`), commit ทีละ phase พร้อม message ชัดเจน
- ถ้า spec ขัดแย้งหรือกำกวม ให้ถามก่อน อย่าเดา
- ภาษาไทยใน UI ทั้งหมด, โค้ด/comment เป็นอังกฤษ
- สร้างไฟล์ `PROGRESS.md` ติดตามว่าทำ phase ไหนเสร็จแล้ว

---

## 1. ภาพรวมระบบ

**ลูกค้า:** กองบริหารจัดการงานเครื่องกล (กบค.) การไฟฟ้าส่วนภูมิภาค (PEA)

**ปัญหา:** เดิมบริหารงานซ่อม/บำรุงเครื่องจักรกล (รถเครน รถกระเช้า รถขุด ฯลฯ) ด้วยกระดาษ ติดตามงานค้างยาก ผู้บริหารไม่เห็นภาพรวม เอกสารราชการทำมือซ้ำซ้อน

**เป้าหมาย:**
1. Digital transformation — workflow บน cloud รวมศูนย์
2. ติดตามงาน real-time — 5 แผนกอัปเดต/ติดตามสถานะ โดยเฉพาะงานค้าง + อายุงาน (aging)
3. RBAC + department scope — คุมสิทธิ์ตามบทบาทและแผนก
4. Dashboard ผู้บริหาร — ภาระงาน/งานค้างแยกตามแผนก
5. สร้างเอกสารราชการอัตโนมัติ (PR/PO/เบิกพัสดุ) — editor แบบ Word + merge ข้อมูลงาน

**ผู้ใช้ 3 บทบาท:** Admin (ผจส.) ลงทะเบียนงาน / Supervisor (ผู้บริหาร) อนุมัติ / Technician (ช่าง) อัปเดตงาน+ใส่รายการเบิก

**ขนาดข้อมูลจริง (จาก migration — 4 ตาราง):** ~3,500 งาน, ~5,200 รายการเบิก, ~150 รายการออกปฏิบัติงาน, 55 พนักงาน (User login), 5 แผนกรับงาน, 56 ประเภทงาน, 37 หน่วยงานผู้ส่ง

---

## 2. Tech Stack

```
Frontend:   Next.js 14 (App Router) + React 18 + TypeScript (strict)
Styling:    Tailwind CSS + shadcn/ui + lucide-react
Charts:     Recharts
Forms:      react-hook-form + zod
Tables:     TanStack Table v8
Editor:     TipTap (rich text, สำหรับ document editor)
PDF:        @react-pdf/renderer (Thai font: TH Sarabun New)

Hosting:    Vercel (Next.js app — serverless/edge)
Database:   Supabase (PostgreSQL) — เข้าถึงผ่าน Prisma ORM
Storage:    Provider-agnostic layer (lib/storage.ts) — dev ใช้ Supabase Storage,
            production สลับเป็น Cloudflare R2 ได้โดยไม่แก้โค้ดส่วนอื่น (ดู §2.2)
Auth:       Supabase Auth (email + password)
            → login ด้วย email หรือรหัสพนักงานก็ได้ (รหัสพนักงาน → lookup email → authenticate)
            → role + department เก็บใน ตาราง User (public.User ผูกกับ auth.users)
            → รองรับ SAML SSO ของ PEA ภายหลัง (Supabase Pro)
Validation: zod (shared client+server)

Tooling:    ESLint + Prettier, Vitest (unit), Playwright (e2e ขั้นพื้นฐาน)
```

> **เหตุผลการเลือก stack:**
> - **Supabase Auth (ไม่ใช่ NextAuth):** auth อยู่ระบบเดียวกับ database — setup เร็ว, moving parts น้อย, จัดการ session/token อัตโนมัติ, และ **RLS ผูกกับ `auth.uid()` ได้จริง** (เป็นด่านความปลอดภัยหลักได้ ไม่ใช่แค่เสริม) พนักงานมี email จริงทุกคน (@pea.co.th, 55 คน ไม่ซ้ำ) จึงใช้ได้ตรงๆ — เรื่อง SSO อนาคต Supabase รองรับ SAML บน Pro plan
> - **login ด้วย email หรือรหัสพนักงาน:** ช่อง login รับทั้งสองแบบ — ถ้ากรอกเป็นตัวเลขล้วน (รหัสพนักงาน) ระบบ lookup email จากตาราง User ก่อน แล้วเรียก Supabase `signInWithPassword({ email, password })` เบื้องหลัง ผู้ใช้ไม่ต้องจำว่าตัวเองใช้แบบไหน
> - **Prisma + Supabase Auth อยู่ด้วยกันได้:** Supabase Auth จัดการตาราง `auth.users` (ระบบของมัน) / Prisma จัดการตาราง business ทั้งหมดรวม `public.User` (profile: role, department, employeeId) ที่ผูกกับ `auth.users.id` ผ่าน FK — sync ตอนสร้าง user
> - **Prisma (ไม่ใช่ Supabase client สำหรับ business data):** type-safe, migration ชัดเจน, schema เป็น source of truth เดียว — ใช้ Supabase client เฉพาะส่วน auth + storage

### 2.1 การเชื่อมต่อ Supabase

```
DATABASE_URL              → Supabase connection pooler (port 6543, pgbouncer) สำหรับ Prisma query
DIRECT_URL                → Supabase direct connection (port 5432) สำหรับ Prisma migrate
NEXT_PUBLIC_SUPABASE_URL  → Supabase project URL (สำหรับ auth client)
NEXT_PUBLIC_SUPABASE_ANON_KEY → anon key (auth ฝั่ง client — ปลอดภัยที่จะ expose)
SUPABASE_SERVICE_ROLE_KEY → service key (server-side: สร้าง user, admin ops — ห้าม expose)
STORAGE_PROVIDER          → "supabase" | "r2" (เลือก storage backend — ดู §2.2)
# ถ้า r2: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
```
(storage keys ใส่เมื่อถึง Phase wire storage จริง — เฟสแรกยังไม่ต้องมี)

ใน `prisma/schema.prisma` datasource:
```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")      // pooler — runtime queries
  directUrl = env("DIRECT_URL")        // direct — migrations
}
```

> **สำคัญ (Vercel + Prisma + Supabase):** Vercel เป็น serverless ต้องใช้ **connection pooler** ของ Supabase (pgbouncer, port 6543) เป็น `DATABASE_URL` ไม่งั้น connection จะหมดเร็ว / ใช้ `directUrl` (port 5432) เฉพาะตอน migrate / เพิ่ม `?pgbouncer=true&connection_limit=1` ใน pooler URL

### 2.2 Storage Strategy (สำคัญ — วางแผนเนื้อที่ตั้งแต่แรก)

**ปัญหา:** Supabase free plan ให้ file storage แค่ **1 GB** และ **pause project หลังไม่ใช้ 7 วัน** — ไม่พอและไม่เหมาะกับ production ราชการ เพราะ:
- ข้อมูลจริงมี ~3,500 งาน อาจมีเอกสารแนบ (ใบเสนอราคา/ใบส่งของ/รูปงาน) หลายพันไฟล์ → ประเมิน 5-20 GB และโตทุกปี (เอกสารราชการไม่ลบ)
- ระบบที่คนใช้จริงโดน auto-pause ไม่ได้

**วิธีแก้ — Provider-agnostic storage layer:**
เขียน `lib/storage.ts` เป็น interface กลาง ไม่ผูกกับ provider ใด:
```typescript
export interface StorageProvider {
  upload(path: string, file: Buffer, contentType: string): Promise<{ key: string }>;
  getSignedUrl(key: string, expiresInSec?: number): Promise<string>;
  delete(key: string): Promise<void>;
}
// implementations: SupabaseStorageProvider (dev), R2StorageProvider (prod)
// เลือกด้วย env STORAGE_PROVIDER = "supabase" | "r2"
```
- DB เก็บแค่ **key/path** (string) ไม่เก็บไฟล์ → database เล็กเสมอ
- **dev/demo:** ใช้ Supabase Storage (ฟรี ง่าย อยู่ที่เดียว)
- **production:** สลับเป็น **Cloudflare R2** (ฟรี 10 GB + ไม่คิดค่า egress — เหมาะกับเอกสารที่โหลดบ่อย) โดยเปลี่ยนแค่ env ไม่แก้โค้ด
- ทางเลือกอื่นถ้าอยากง่าย: Supabase Pro ($25/เดือน) ได้ storage 100 GB + ไม่ pause

> **หมายเหตุ:** เฟสแรกของการ build (ดู Build Order) **ยังไม่ทำ upload จริง** — สร้าง interface ไว้ก่อน, field `attachments` เก็บเป็น array ว่าง การ wire storage จริงเป็น Phase ท้ายๆ เมื่อตัดสินใจ provider แล้ว

---

## 3. โครงสร้างโปรเจกต์

```
mechanical-wms/
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts                      ← seed mock + master data
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── (auth)/login/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx            ← Sidebar + Topbar shell
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── tasks/page.tsx
│   │   │   ├── tasks/new/page.tsx
│   │   │   ├── approvals/page.tsx
│   │   │   ├── documents/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── templates/page.tsx
│   │   │   │   ├── templates/[id]/edit/page.tsx
│   │   │   │   └── [docId]/page.tsx
│   │   │   ├── history/completed/page.tsx
│   │   │   ├── history/cancelled/page.tsx
│   │   │   └── settings/page.tsx
│   │   └── api/                      ← route handlers (หรือ tRPC routers)
│   ├── components/
│   │   ├── ui/                       ← shadcn primitives
│   │   ├── layout/{Sidebar,Topbar,...}.tsx
│   │   ├── dashboard/{MetricCard,DeptSummaryTable,WorkloadPie,...}.tsx
│   │   ├── tasks/{TaskTable,JobDetailSheet,ProcurementList,StatusBadge,StageBadge,AgingCell,...}.tsx
│   │   ├── documents/{DocEditor,MergeFieldMenu,PdfRenderer,...}.tsx
│   │   └── shared/
│   ├── lib/
│   │   ├── auth.ts                   ← Supabase Auth helpers + getSessionUser() (session→User)
│   │   ├── access.ts                 ← RBAC + department scope (ดู §6)
│   │   ├── format-thai.ts            ← formatThaiDate (พ.ศ.), formatTHB, bahtText
│   │   ├── job-type.ts               ← isVehicleJob() + master list 56 ประเภท
│   │   ├── enums.ts                  ← departments, requesterUnits, statuses
│   │   ├── db.ts                     ← Prisma client (singleton — กัน hot-reload leak)
│   │   └── storage.ts                ← StorageProvider interface + impl (Supabase/R2) ดู §2.2
│   ├── types/
│   └── server/
├── data/                             ← CSV ต้นฉบับ + migration scripts
│   ├── migrate-users.ts
│   ├── migrate-jobs.ts
│   ├── migrate-procurement.ts
│   └── migrate-fieldtrips.ts
├── public/fonts/                     ← TH Sarabun New (.ttf) สำหรับ PDF
├── .env.local                        ← Supabase keys (ดู §2.1) — ห้าม commit
├── .env.example                      ← template ไม่มีค่าจริง
├── vercel.json                       ← build config (ถ้าจำเป็น)
├── CLAUDE.md                         ← เอกสารนี้
└── PROGRESS.md
```

---

## 4. Data Model (Prisma Schema)

> มาจาก database จริง 2 ตาราง อย่าเพิ่ม/ลด field โดยไม่จำเป็น

```prisma
// ===== ENUMS =====
enum UserRole { ADMIN  SUPERVISOR  TECHNICIAN }
// จาก Level เดิม: Admin→ADMIN, Manager→SUPERVISOR, SLA→SUPERVISOR, User→TECHNICIAN

enum Department { PSK1  PSK2  PSC  PTC  PPJ }
// แผนกรับงาน (Job.assignedDept) 5 ค่า: ผซก.1=PSK1, ผซก.2=PSK2, ผซค.=PSC, ผทค.=PTC, ผพจ.=PPJ

enum UserDepartment { PSK1  PSK2  PSC  PTC  PPJ  PJS  KBC }
// แผนกพนักงาน 7 ค่า (เพิ่ม ผจส.=PJS, กบค.=KBC จาก 5 แผนกช่าง)
// User ที่สังกัด PJS/KBC ไม่มีงานช่างของตัวเอง — scope ดู §6

enum JobStatus {
  IN_PROGRESS              // ระหว่างดำเนินการ
  PENDING_APPROVAL_CLOSE   // ขออนุมัติปิดงาน
  PENDING_APPROVAL_CANCEL  // ขออนุมัติยกเลิกเลขงาน
  CLOSED                   // ปิดงาน
  CANCELLED                // ยกเลิกเลขงาน
}

enum PendingStage {
  REVIEW        // ตรวจสอบรายละเอียด
  WAITING       // รอดำเนินการ
  SOURCING      // จัดหาอะไหล่
  IN_PROGRESS   // ดำเนินการ
  CLOSING       // ปิดงาน
}

enum ProcurementType { STOCK  PURCHASE  HIRE }
// เบิกคลัง=STOCK, จัดซื้อ=PURCHASE, จัดจ้าง=HIRE

enum DocStatus { DRAFT  PENDING_SIGN  SIGNED  ISSUED  VOID }

// ===== MODELS =====
model User {
  id           String         @id @default(cuid())
  authUserId   String         @unique  // = auth.users.id ของ Supabase Auth (ผูก identity)
  employeeId   String         @unique  // รหัสพนักงาน (6 หลัก) — login ด้วย email หรือรหัสนี้
  email        String         @unique  // @pea.co.th — Supabase Auth ใช้ยืนยันตัวตน
  role         UserRole       // จาก Level
  department   UserDepartment // แผนกพนักงาน (7 ค่า)
  fullName     String
  position     String         // พชง.7, หผ., รก., นบท.8 ฯลฯ
  affiliation  String?        // สังกัดเต็ม "ผซก.1 กบค. ฝบร...."
  avatarUrl    String?        // storage Phase 9
  active       Boolean        @default(true)
  createdAt    DateTime       @default(now())
  auditLogs    AuditLog[]
  // password ไม่เก็บที่นี่ — Supabase Auth จัดการใน auth.users
}

model Job {
  id                 String        @id @default(cuid())
  jobNo              String        @unique  // "9/E 4185/69" — จากระบบสารบรรณ, ผจส.กรอกเอง, ห้ามซ้ำ
  jobType            String        // 1 ใน 56 ประเภท
  assignedDept       Department    // แผนกผู้รับงาน
  requesterUnit      String        // หน่วยงานผู้ส่ง (ภายนอก)
  status             JobStatus     @default(IN_PROGRESS)
  pendingStage       PendingStage? @default(REVIEW)
  description        String        @db.Text
  pendingDetail      String?       @db.Text
  assigneeName       String?
  operators          String?
  assetBrandModel    String?       // เฉพาะงานรถ
  assetPlateNo       String?       // เฉพาะงานรถ
  workLocation       String?
  receivedDate       DateTime
  closedDate         DateTime?
  approverName       String?
  completionDocNo    String?
  cancellationReason String?       @db.Text
  rejectionReason    String?       @db.Text
  note               String?       @db.Text
  attachments        String[]      // storage keys (wire ใน Phase 9 — ดู §2.2)
  closingDocuments   String[]      // storage keys (wire ใน Phase 9)
  procurementItems   ProcurementItem[]
  fieldTrips         FieldTrip[]   // การออกปฏิบัติงาน (เฉพาะงานที่ต้องออกหน้างาน)
  documents          GeneratedDoc[]
  auditLogs          AuditLog[]
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt
  // agingMonths เป็น computed (คำนวณจาก receivedDate) — ไม่เก็บใน DB

  @@index([assignedDept, status])
  @@index([pendingStage])
}

model ProcurementItem {
  id                  String          @id @default(cuid())
  job                 Job             @relation(fields: [jobNo], references: [jobNo])
  jobNo               String
  seq                 String?
  type                ProcurementType
  vendor              String?
  invoiceNo           String?         // เลขที่ใบสำคัญ (format อิสระ)
  itemCount           Int?
  amountInclVat       Decimal?        @db.Decimal(12,2)  // ใช้เป็นหลัก
  amountExclVat       Decimal?        @db.Decimal(12,2)
  withdrawDate        DateTime?       // เบิกคลัง
  approvedDate        DateTime?       // จัดซื้อ/จัดจ้าง
  vendorDeliveredDate DateTime?
  dueDate             DateTime?
  attachments         String[]
  createdAt           DateTime        @default(now())

  @@index([jobNo])
}

model FieldTrip {
  id            String    @id @default(cuid())
  job           Job       @relation(fields: [jobNo], references: [jobNo])
  jobNo         String
  tripNo        Int       @default(1)   // ครั้งที่ออก (1 งานออกได้หลายครั้ง)
  operatorIds   String[]  // รหัสพนักงานที่ออกปฏิบัติงาน (comma-separated เดิม → array; FK→User.employeeId)
  departureDate DateTime?
  returnDate    DateTime?
  location      String?
  note          String?
  createdAt     DateTime  @default(now())

  @@index([jobNo])
}

model DocTemplate {
  id          String         @id @default(cuid())
  code        String         // PR, PO, STK, RCV, CUS
  name        String
  category    String         // procurement | warehouse | internal | custom
  scope       String         // SYSTEM | ORG | DEPARTMENT | PERSONAL
  contentJson Json           // โครงเอกสาร (TipTap doc + merge fields)
  isLocked    Boolean        @default(false)
  createdBy   String
  version     Int            @default(1)
  createdAt   DateTime       @default(now())
  documents   GeneratedDoc[]
}

model GeneratedDoc {
  id           String      @id @default(cuid())
  documentNo   String      @unique  // PR-2569-00001
  title        String
  template     DocTemplate @relation(fields: [templateId], references: [id])
  templateId   String
  job          Job?        @relation(fields: [jobNo], references: [jobNo])
  jobNo        String?
  contentJson  Json        // snapshot เนื้อหา + ค่าที่ merge แล้ว
  status       DocStatus   @default(DRAFT)
  pdfUrl       String?
  createdBy    String
  createdAt    DateTime    @default(now())
  issuedAt     DateTime?
  voidedReason String?
}

model AuditLog {
  id        String   @id @default(cuid())
  job       Job?     @relation(fields: [jobId], references: [id])
  jobId     String?
  user      User     @relation(fields: [userId], references: [id])
  userId    String
  userName  String
  action    String   // เปลี่ยนสถานะ, เพิ่มรายการเบิก, อนุมัติ, ...
  fromValue String?
  toValue   String?
  timestamp DateTime @default(now())

  @@index([jobId])
}
```

---

## 5. Enums & Master Data (ค่าจริง)

สร้าง `src/lib/enums.ts` พร้อม mapping enum↔ไทย:

```typescript
export const DEPT_LABEL: Record<Department, string> = {
  PSK1: "ผซก.1", PSK2: "ผซก.2", PSC: "ผซค.", PTC: "ผทค.", PPJ: "ผพจ.",
};

export const STATUS_LABEL: Record<JobStatus, string> = {
  IN_PROGRESS: "ระหว่างดำเนินการ",
  PENDING_APPROVAL_CLOSE: "ขออนุมัติปิดงาน",
  PENDING_APPROVAL_CANCEL: "ขออนุมัติยกเลิกเลขงาน",
  CLOSED: "ปิดงาน", CANCELLED: "ยกเลิกเลขงาน",
};

export const STAGE_LABEL: Record<PendingStage, string> = {
  REVIEW: "ตรวจสอบรายละเอียด", WAITING: "รอดำเนินการ",
  SOURCING: "จัดหาอะไหล่", IN_PROGRESS: "ระหว่างดำเนินการ", CLOSING: "ปิดงาน",
};

export const PROCUREMENT_LABEL: Record<ProcurementType, string> = {
  STOCK: "เบิกคลัง", PURCHASE: "จัดซื้อ", HIRE: "จัดจ้าง",
};

export const USER_DEPT_LABEL: Record<UserDepartment, string> = {
  PSK1: "ผซก.1", PSK2: "ผซก.2", PSC: "ผซค.", PTC: "ผทค.", PPJ: "ผพจ.",
  PJS: "ผจส.", KBC: "กบค.",
};

// Level (ระบบเดิม) → UserRole
export const LEVEL_TO_ROLE: Record<string, UserRole> = {
  "Admin": "ADMIN", "Manager": "SUPERVISOR", "SLA": "SUPERVISOR", "User": "TECHNICIAN",
};
```

- **56 ประเภทงาน + 37 หน่วยงานผู้ส่ง** อยู่ใน `migration_config.json` (แนบมาด้วย) — import เป็น master list
- `isVehicleJob(jobType)`: regex `/รถ|ยานพาหนะ|เครน|กระเช้า|ขุด|โฟล์คลิฟท์|ฮอทไลน์/`

---

## 6. RBAC + Department Scope (สำคัญที่สุด — enforce ทั้ง client + server)

> **กฎทองคำ:** การกรองข้อมูลตามแผนกต้อง enforce ที่ **server** ทุก endpoint ไม่ใช่แค่ซ่อน UI — เพราะเป็น security boundary จริง client ทำเพื่อ UX, server ทำเพื่อความปลอดภัย

```typescript
// src/lib/access.ts
// SessionUser มาจาก: Supabase Auth session (auth.uid) → lookup public.User → { role, department, employeeId, ... }
// helper getSessionUser() ใน lib/auth.ts: อ่าน supabase session ฝั่ง server แล้ว join ตาราง User
export const access = {
  // ใครเห็นงานของใคร
  jobScope(user: SessionUser): Prisma.JobWhereInput {
    if (user.role === "ADMIN" || user.role === "SUPERVISOR") return {}; // ทุกแผนก
    // TECHNICIAN: ถ้าสังกัดแผนกช่าง (5 แผนก) → เห็นเฉพาะแผนกตน
    const deptMap: Record<string, Department> = { PSK1:"PSK1",PSK2:"PSK2",PSC:"PSC",PTC:"PTC",PPJ:"PPJ" };
    if (user.department in deptMap) return { assignedDept: deptMap[user.department] };
    // TECHNICIAN ที่สังกัด ผจส.(PJS)/กบค.(KBC) ไม่มีงานช่างของตัวเอง
    // → default: ไม่เห็นงานช่างใดเลย (ปรับตามที่ กบค. กำหนด — ดูหมายเหตุ)
    return { id: "__none__" };
  },
  canEditJob(user: SessionUser, job: Job): boolean {
    if (user.role === "ADMIN") return true;
    if (user.role === "SUPERVISOR") return false;                      // อ่านอย่างเดียว
    return user.role === "TECHNICIAN" && job.assignedDept === user.department;
  },
  canRegisterJob: (u: SessionUser) => u.role === "ADMIN",
  canApprove:     (u: SessionUser) => u.role === "SUPERVISOR",
  canEditVehicleInfo(user: SessionUser, job: Job): boolean {
    // ยี่ห้อ/ทะเบียน: ช่างแผนกเจ้าของ + Admin
    return access.canEditJob(user, job);
  },
};
```

| การกระทำ | ADMIN | SUPERVISOR | TECHNICIAN |
|---|---|---|---|
| ดูงานทุกแผนก | ✅ | ✅ | ❌ (เฉพาะแผนกตน) |
| แก้สถานะ/ข้อมูล/รายการเบิก | ✅ ทุกแผนก | ❌ อ่านอย่างเดียว | ✅ เฉพาะแผนกตน |
| ลงทะเบียนงานใหม่ | ✅ | ❌ | ❌ |
| อนุมัติ/ไม่อนุมัติ | ❌ | ✅ ทุกแผนก | ❌ |
| กรอกยี่ห้อ/ทะเบียน (งานรถ) | ✅ | ❌ | ✅ เฉพาะแผนกตน |

ทุก API route ต้อง: (1) ตรวจ session, (2) apply `jobScope()` ใน query, (3) ตรวจ permission ก่อน mutation

> **ต้องยืนยันกับ กบค. (TODO):** (1) "SLA" คือ role อะไร — ชั่วคราว map เป็น SUPERVISOR / (2) พนักงานสังกัด ผจส.(PJS)/กบค.(KBC) ที่เป็น role TECHNICIAN ควรเห็นงานอะไร — ชั่วคราวตั้งให้ไม่เห็นงานช่าง (ผจส.ตัวจริงน่าจะเป็น ADMIN, กบค.น่าจะเป็น Manager/SUPERVISOR อยู่แล้ว) ปรับเมื่อได้ข้อมูลจริง

### 6.1 Row Level Security (RLS) — defense-in-depth บน Supabase

ตอนนี้ใช้ Supabase Auth แล้ว `auth.uid()` ใช้งานได้จริงใน RLS policy — แต่ scope หลักของ business data ยังทำที่ application layer (lib/access.ts) เพราะเข้าถึงผ่าน **Prisma** (service connection) ที่ logic ซับซ้อนกว่า (role × department × action) เขียนเป็น TypeScript ชัดกว่า SQL policy:
- **เปิด RLS ทุกตาราง + default deny** — กันการเข้าถึง DB ตรงผ่าน anon key ที่อาจหลุด
- Prisma ใช้ service connection → ไม่ถูก RLS บล็อก (ถูกต้องตามดีไซน์ เพราะ enforce scope ที่ app layer แล้ว)
- **ห้ามใช้ anon key เข้าถึงตาราง business จาก client** — ทุก query ผ่าน Next.js server (Prisma) เท่านั้น / anon key ใช้เฉพาะ auth flow
- ตาราง `public.User`: ตั้ง RLS ให้ user อ่าน profile ตัวเองได้ผ่าน `auth.uid() = authUserId` (เผื่อ client ต้องการข้อมูล profile)

> สรุป: application layer (Prisma + lib/access.ts) = ด่านหลัก, RLS = ตาข่ายนิรภัยชั้นสอง

---

## 7. Business Logic สำคัญ

### 7.1 เลขงาน (jobNo)
- **ผจส. กรอกเอง** (จากระบบสารบรรณ กฟภ.) — ไม่ auto generate
- ต้อง unique (DB constraint + เช็คตอน submit) — ถ้าซ้ำ error "เลขงานนี้มีอยู่แล้วในระบบ"
- format เดิม "9/E 4185/69" — เก็บตามที่กรอก ห้ามแปลง

### 7.2 สองมิติสถานะ
- `status` (workflow) + `pendingStage` (ขั้นตอนงานค้าง) แยกกัน
- **5 การ์ด Dashboard นับจาก `pendingStage`** ของงานที่ยังไม่ CLOSED/CANCELLED
- ต้องสอดคล้องกัน: งาน CLOSED ไม่มี pendingStage

### 7.3 อายุงาน (aging) — computed
- คำนวณ runtime: เดือนจาก `receivedDate` ถึงปัจจุบัน — ไม่เก็บใน DB
- ระดับสี: <3 เดือน เขียว / 3-6 เหลือง / 6-12 ส้ม / >12 แดง

### 7.4 ยี่ห้อ/ทะเบียน — conditional
- แสดงเฉพาะงานรถ (`isVehicleJob`) / ช่างแผนกเจ้าของกรอกเอง (ดู §6)

### 7.5 รายการเบิก (ProcurementItem) — one-to-many
- 1 งานมีได้หลายรายการ (เฉลี่ย ~2, สูงสุด 14)
- ชนิด: เบิกคลัง/จัดซื้อ/จัดจ้าง — **field วันที่ต่างกันตามชนิด** (เบิกคลัง→withdrawDate / จัดซื้อ-จัดจ้าง→approvedDate+vendorDeliveredDate+dueDate)
- ยอดรวมงาน = SUM(amountInclVat)

### 7.6 วันที่
- ปีปัจจุบันระบบ = พ.ศ. 2569 / แสดงผล พ.ศ. ("15 พ.ค. 2569") / เก็บ DB เป็น UTC ISO
- `formatThaiDate()` แปลง ISO → ไทย

### 7.7 การอนุมัติ
- งาน PENDING_APPROVAL_CLOSE/CANCEL → Supervisor อนุมัติ (→ CLOSED/CANCELLED) หรือไม่อนุมัติ (→ IN_PROGRESS + บันทึก rejectionReason)
- ทุก action เขียน AuditLog

### 7.8 การออกปฏิบัติงาน (FieldTrip) — one-to-many + many-to-many
- เฉพาะงานที่ต้องออกหน้างาน (ซ่อม/บำรุงรักษา) — งานในสำนักงานไม่มี
- 1 งานออกได้หลายครั้ง (tripNo) / แต่ละครั้งมีผู้ออกหลายคน (operatorIds → FK User.employeeId)
- แสดงชื่อพนักงานจาก operatorIds (lookup User) — ตอนเพิ่มเลือกจาก dropdown รายชื่อพนักงาน

### 7.9 User & Login
- login ด้วย **email หรือรหัสพนักงาน** + password — ถ้ากรอกตัวเลขล้วน (รหัสพนักงาน) → lookup email จากตาราง User → เรียก Supabase `signInWithPassword({ email, password })`
- Supabase Auth จัดการ session/token / `public.User` เก็บ profile (role, department, employeeId) ผูก `authUserId = auth.users.id`
- role จาก Level เดิม (ดู §5) / แผนกพนักงาน 7 ค่า (ต่างจากแผนกรับงาน 5 ค่า)
- สร้าง user ใหม่: Admin เท่านั้น → server เรียก Supabase Admin API สร้าง auth user + insert public.User (sync) / ไม่มี self-signup (ปิด signup ใน Supabase settings)
- password เดิม plaintext "test1234" → ตอน migrate สร้างผ่าน Supabase Admin API (จัดการ hash เอง), บังคับเปลี่ยนครั้งแรก (แนะนำ)

---

## 8. UI/UX & Design System

### 8.1 Design Tokens
```
Brand:  pea-blue-900 #0B2545 / blue-700 #13315C / blue-500 #1E5AA8
        purple-600 #6B4DE6 / purple-100 #EEEAFB
Gray:   50 #F8FAFC / 100 #F1F5F9 / 200 #E2E8F0 / 500 #64748B / 900 #0F172A
Status: IN_PROGRESS #3B82F6 / PENDING_CLOSE #6B4DE6 / PENDING_CANCEL #F97316 / CLOSED #10B981 / CANCELLED #EF4444
Stage:  REVIEW #F59E0B / SOURCING #8B5CF6 / WAITING #64748B / IN_PROGRESS #3B82F6 / CLOSING #10B981
Aging:  fresh #10B981 / mid #F59E0B / warn #F97316 / crit #DC2626
```
- Font: IBM Plex Sans Thai / Card radius rounded-2xl / Button rounded-xl / shadow-sm (card) shadow-xl (modal)
- ตัวเลข tabular-nums / transition duration-200

### 8.2 หลักการ — Clean / Minimal / Progressive Disclosure
- เปิดมาเห็นเฉพาะสิ่งจำเป็น ที่เหลือซ่อนหลัง toggle/dropdown/accordion
- Filter เป็นปุ่ม toggle (ไม่กางเต็มแถว) + chip แสดง filter ที่ active + ปุ่มล้าง
- เครื่องมือรองยุบใน overflow menu / action แถวแสดงตอน hover
- one primary action ต่อหน้า / กล้าเว้น whitespace
- **ห้าม emoji** — lucide-react เท่านั้น, `strokeWidth={1.75}`

### 8.3 ทุกหน้าต้องมี
loading (skeleton) / empty state (icon+ข้อความไทย+CTA) / error state / responsive (sidebar→drawer < md) / keyboard nav

---

## 9. หน้าจอ (รายละเอียดครบในตัว)

> ทุกหน้ายึดหลัก §8 (clean/minimal/progressive disclosure, ห้าม emoji, lucide strokeWidth 1.75, วันที่ พ.ศ. 2569) และ scope ตาม §6

### 9.0 Layout กลาง (ทุกหน้าในกลุ่ม (app))
- **Topbar:** โลโก้+ชื่อระบบ / ช่องค้นหากลาง / Account info (ชื่อ+ตำแหน่ง+แผนก) / ปุ่ม logout / (เฉพาะ demo/dev เพิ่ม Account Switcher สลับ 7 บัญชีเพื่อทดสอบ scope)
- **Sidebar (ยุบได้, active highlight, ใช้ lucide icons):**
  - ภาพรวมระบบ (`LayoutDashboard`) → แดชบอร์ด
  - บริหารจัดการงาน (`ClipboardList`) → ลงทะเบียนงานใหม่ (`FilePlus2`, เฉพาะ Admin), ติดตามงานค้าง (`ListTodo`)
  - อนุมัติและตรวจสอบ (`CheckCircle2`) → งานรออนุมัติ (`BadgeCheck`, badge แดงนับจำนวน, เฉพาะ Supervisor)
  - ระบบเอกสาร (`FileText`) → คลังเทมเพลต (`LayoutTemplate`), จัดหน้าและสร้างเอกสาร (`FileEdit`)
  - ทะเบียนประวัติ (`Archive`) → รายการงานเสร็จ (`CheckCheck`), รายการงานยกเลิก (`XCircle`)
  - ตั้งค่า (`Settings`) → โปรไฟล์, จัดการผู้ใช้ (Admin), ออกจากระบบ (`LogOut`)
  - มือถือ: sidebar → drawer

### 9.1 Login (`/login`)
- Split-screen: ซ้าย (60%) brand panel gradient pea-blue-900→700 + โลโก้ PEA + ชื่อระบบ / ขวา (40%) ฟอร์ม
- ช่อง **email หรือรหัสพนักงาน** (icon User, รับทั้ง 2 แบบ) + password (icon Lock + toggle แสดง/ซ่อน) + "จดจำการเข้าสู่ระบบ" + ปุ่มเข้าสู่ระบบ (loading state) + ลิงก์ลืมรหัส (Supabase reset password ผ่าน email)
- กรอกตัวเลขล้วน → lookup email ก่อน authenticate / กรอก email → ใช้ตรง
- กรอกผิด → error ใต้ฟอร์ม / ถูก → ไป dashboard ตาม role
- **กล่อง "บัญชีทดลอง" (collapsible, เฉพาะ dev/demo)**: ปุ่ม auto-fill ตัวอย่างพนักงานแต่ละ role+แผนก (จากข้อมูลจริง)

### 9.2 Dashboard (`/dashboard`)
- **Filter bar (minimal):** เลือกเดือน (dropdown พ.ศ. default ปัจจุบัน 2569) + ช่องค้นหา แสดงตลอด / ตัวกรองอื่นซ่อนหลังปุ่ม "ตัวกรอง" (icon Filter) เผยเป็น popover / filter active = chip ถอดได้
- **5 metric cards (นับจาก `pendingStage` ของงานที่ยังไม่ CLOSED/CANCELLED):** ตรวจสอบรายละเอียด(REVIEW) / จัดหาอะไหล่(SOURCING) / รอดำเนินการ(WAITING) / ระหว่างดำเนินการ(IN_PROGRESS) / ปิดงาน(CLOSING) — ไอคอนในวงกลม soft tint + ตัวเลขใหญ่ tabular-nums + delta เทียบเดือนก่อน + hover ยก + คลิกกรองตาราง
- **ตารางสรุปตามแผนก (5 แผนก):** แผนก | งานเข้า | งานเสร็จ | ค้าง<3ด | 3-6ด | 6-12ด | >1ปี | รวมค้าง — ช่อง aging พื้นหลังสีตามความรุนแรง + แถวรวมล่าง (ตัวหนา) + คลิก cell drill-down
- **กราฟวงกลม:** สัดส่วนงานค้างตาม 5 แผนก (Recharts) + ตัวเลขรวมตรงกลาง
- **ตารางงานค้างละเอียด:** เลขงาน | ประเภทงาน | แผนก | สถานะ(badge) | ขั้นตอน(badge) | อายุงาน | หน่วยงานผู้ส่ง — คลิกแถวเปิด detail
- **scope:** TECHNICIAN เห็นเฉพาะแผนกตน (การ์ด/ตาราง/กราฟ นับเฉพาะแผนกตน, ซ่อนตารางเปรียบเทียบแผนกอื่น) / ADMIN+SUPERVISOR เห็นครบ

### 9.3 ติดตามงานค้าง (`/tasks`)
- **Toolbar minimal:** ช่องค้นหา (เด่นซ้าย) + ปุ่ม "ตัวกรอง" (popover: สถานะ/ขั้นตอน/แผนก[เฉพาะ Admin+Supervisor]/ช่วงวันที่) + chip filter active + ปุ่ม overflow (⋯: export/ตั้งค่าคอลัมน์/sort) + ปุ่ม "ลงทะเบียนงานใหม่" (primary, เฉพาะ Admin)
- **ตาราง (TanStack):** เลขงาน | ประเภทงาน | แผนกผู้รับ | หน่วยงานผู้ส่ง | สถานะ | ขั้นตอน | วันที่รับ | อายุงาน(เดือน) | ผู้รับผิดชอบ — หัว sticky, hover, sort, action(⋯)แสดงตอน hover, ผู้รับผิดชอบว่าง="—", คอลัมน์รองซ่อนได้
- **scope:** TECHNICIAN เห็นเฉพาะงานแผนกตน (กรองที่ server)
- **Row → Job Detail Sheet (slide ขวา, max-w-2xl, accordion พับได้):**
  1. ข้อมูลงาน (เปิด default) — ประเภทงาน/หน่วยงานผู้ส่ง/แผนก/รายละเอียด/รายละเอียดงานค้าง/สถานที่/ผู้ปฏิบัติงาน (อ่านอย่างเดียว) + **ยี่ห้อ/ทะเบียน เฉพาะงานรถ** (`isVehicleJob`) แก้ได้โดยช่างแผนกเจ้าของ+Admin
  2. อัพเดทขั้นตอน/สถานะ (เปิด default) — dropdown เปลี่ยน pendingStage + status (disable ตัวที่ไม่มีสิทธิ์ตาม role)
  3. รายการเบิก/จัดซื้อ/จัดจ้าง (เปิด default) — ตาราง one-to-many: ชนิด(เบิกคลัง/จัดซื้อ/จัดจ้าง) | ผู้ขาย | เลขใบสำคัญ | จำนวนรายการ | เงินรวมภาษี | เงินไม่รวมภาษี | วันที่ | ลบ — **field วันที่เปลี่ยนตามชนิด** + ปุ่มเพิ่มรายการ + ยอดรวม SUM(เงินรวมภาษี) + นับแยกชนิด — แก้ได้เฉพาะช่างแผนกเจ้าของ+Admin
  4. การออกปฏิบัติงาน (พับ, แสดงเฉพาะงานที่ออกหน้างาน เช่น ซ่อม/บำรุงรักษา) — list FieldTrip: ครั้งที่ | ผู้ออกปฏิบัติงาน (ชื่อพนักงานจาก operatorIds) | วันที่ออก-กลับ | สถานที่ | หมายเหตุ — เพิ่ม/แก้ได้โดยช่างแผนกเจ้าของ+Admin / ผู้ออกเลือกจากรายชื่อพนักงาน (multi-select)
  5. เอกสาร (พับ, ปิด default) — list เอกสารแนบ+เอกสารปิดงาน (storage Phase 9)
  6. ประวัติการดำเนินการ (พับ, ปิด default) — timeline จาก AuditLog
  - ปุ่มท้าย sticky: บันทึก / ขออนุมัติปิดงาน / ขออนุมัติยกเลิกเลขงาน (confirm+เหตุผล)
  - SUPERVISOR เห็นทุกงานแต่ field read-only / ช่างเปิดงานแผนกอื่นไม่ได้

### 9.4 ลงทะเบียนงานใหม่ (`/tasks/new`, เฉพาะ Admin)
- **ช่อง [เลขงาน] กรอกเอง** (ช่องแรก, required) — จากระบบสารบรรณ กฟภ. **ไม่ auto generate** / เช็คซ้ำ real-time: ซ้ำ→error แดง "เลขงานนี้มีอยู่แล้วในระบบ" ปิด submit / ไม่ซ้ำ→ติ๊กเขียว / placeholder "9/E xxxx/69"
- ช่องอื่น: ประเภทงาน(dropdown 56) / หน่วยงานผู้ส่ง(dropdown) / แผนกผู้รับ(5) / รายละเอียด / สถานที่ / วันที่รับงาน / แนบไฟล์ (UI drag-drop, wire Phase 9)
- **ยี่ห้อ/ทะเบียน — slide ขึ้นเฉพาะเมื่อเลือกประเภทงานรถ** (`isVehicleJob`) / ไม่ required (ช่างกรอกทีหลัง)
- งานใหม่: status=IN_PROGRESS, pendingStage=REVIEW
- **Flow:** ปุ่ม "บันทึกและสร้างเลขงาน" → validate+เช็คซ้ำ → **modal preview** (ใบสรุป เลขงานเด่น + "ตรวจสอบข้อมูลก่อนยืนยัน") → ปุ่ม "ยืนยันการสร้างงาน" + "แก้ไข"(กลับไปแก้ ไม่ล้างข้อมูล) → บันทึก+toast+audit log

### 9.5 งานรออนุมัติ (`/approvals`, เฉพาะ Supervisor)
- การ์ดสรุป: รออนุมัติทั้งหมด / รออนุมัติปิดงาน(PENDING_APPROVAL_CLOSE) / รออนุมัติยกเลิก(PENDING_APPROVAL_CANCEL)
- รายการ: เลขงาน/ประเภทงาน/แผนก/เหตุผล + ปุ่ม **อนุมัติ**(เขียว) / **ไม่อนุมัติ**(แดง) — คลิกดูรายละเอียดก่อน
- อนุมัติ → status→CLOSED/CANCELLED + toast + รายการหาย + badge ลด / ไม่อนุมัติ → ช่องกรอก rejectionReason → status→IN_PROGRESS — ทุก action เขียน AuditLog
- role อื่นเห็น read-only หรือเมนูซ่อน

### 9.6 ระบบเอกสาร
- **คลังเทมเพลต (`/documents/templates`):** ปุ่มสร้างใหม่ + filter(ประเภท/ขอบเขต) + grid การ์ด (thumbnail A4, ชื่อ, badge ประเภท+ขอบเขต, เทมเพลตระบบมีไอคอนกุญแจ, hover→ปุ่มใช้/แก้/คัดลอก) + 4 เทมเพลตเริ่มต้น (PR/PO/ใบเบิกพัสดุ/ใบรับ-คืนพัสดุ)
- **Document Editor (`/documents/templates/[id]/edit`) — แบบ Word/Google Docs (TipTap), ไม่ใช่ canvas:**
  - แถบบน: ชื่อเอกสาร inline + auto-save + เมนูแบบ Docs (ไฟล์/แก้ไข/แทรก/รูปแบบ) + ปุ่มบันทึก/ดูตัวอย่าง/ส่งออก PDF
  - **Formatting toolbar (เหมือน Word):** undo/redo / ฟอนต์(TH Sarabun New) + ขนาด / ตัวหนา-เอียง-ขีดเส้นใต้ / สี / จัดชิด / bullet-เลขลำดับ / แทรกตาราง-รูป-เส้น / **ปุ่ม "แทรกข้อมูลงาน"**
  - กลาง: หน้ากระดาษ A4 (เงา, margin) — เนื้อหา flow ต่อเนื่อง, contentEditable พิมพ์แก้ได้จริง
  - **Merge field (เหมือน mail merge):** ชิปสีฟ้า «เลขที่งาน» «วันที่» «ยอดรวม» / ปุ่มแทรกข้อมูลงาน→dropdown(เลขงาน/ประเภท/แผนก/หน่วยงานผู้ส่ง/วันที่/ตารางรายการเบิก/ยอดรวม/ยอดรวมเป็นตัวอักษร) / โหมดดูตัวอย่าง→แทนที่ด้วยข้อมูลจริงจากงาน
  - แถบขวา (ยุบได้): แท็บ "ข้อมูลงาน"(เลือกงานผูกเอกสาร) + "รูปแบบหน้า"(ขนาด/แนว/ขอบ)
  - ดูตัวอย่าง/ส่งออก → modal PDF เต็มหน้า (merge แล้ว, TH Sarabun New)
- เลขเอกสารอัตโนมัติ: PR-2569-00001 (รีเซ็ตตามปีงบประมาณ) / เอกสาร ISSUED = immutable

### 9.7 ประวัติ (`/history/completed`, `/history/cancelled`)
- ตารางงานเสร็จ (CLOSED) / งานยกเลิก (CANCELLED) — filter+search แบบเดียวกับติดตามงาน, scope ตาม role, คลิกดู detail (read-only)

### 9.8 ตั้งค่า (`/settings`)
- โปรไฟล์ผู้ใช้ / เปลี่ยนรหัสผ่าน / **จัดการผู้ใช้ (เฉพาะ Admin):** สร้าง/แก้/ปิดผู้ใช้ + กำหนด role+department / logout

---

## 10. Data Migration

สร้าง scripts ใน `data/` แปลง CSV เดิม → DB:
- `migrate-users.ts` — จาก `Account_-_Account.csv` (10 cols, 55 แถว) → สร้าง Supabase auth user ผ่าน Admin API (email + password เดิม) + insert `public.User` (employeeId, role จาก Level, แผนก 7 ค่า, authUserId sync) ดู `migration_mapping_3.md` (รันก่อนตารางอื่น เพราะ FieldTrip อ้าง employeeId)
- `migrate-jobs.ts` — จาก `Account_-_งาน_กบค.csv` (27 cols, ~3,500 แถว) ดู mapping ใน `migration_mapping.md`
- `migrate-procurement.ts` — จาก `Account_-_เบิกอะไหล่.csv` (14 cols, ~5,200 แถว) ดู `migration_mapping_2.md`
- `migrate-fieldtrips.ts` — จาก `Account_-_การออกปฏิบัติงาน.csv` (8 cols, ~150 แถว) → FieldTrip; split operatorIds (comma→array) ดู `migration_mapping_3.md`

**ข้อควรระวัง:**
- วันที่ 2 format ปนกัน: `วันที่รับงาน` D/M/YYYY, `แก้ไขข้อมูลล่าสุด`/procurement M/D/YYYY — parse แยก
- เลขงาน ~0.2% ว่าง → drop
- ประเภทงานพิมพ์ผิด (จัดซื้้อ) → clean ด้วย mapping table
- คอลัมน์ "ลำดับ" ใน procurement มีค่าเพี้ยน → sanitize
- ProcurementItem.jobNo ต้อง match Job ที่มีอยู่ (รายงาน orphan ที่ไม่ match)
- FieldTrip.jobNo ต้อง match Job / FieldTrip.operatorIds แต่ละตัวต้อง match User.employeeId (รายงานตัวที่ไม่ match)
- ลำดับ migrate: **users → jobs → procurement → fieldtrips** (FK dependency)
- password: สร้างผ่าน Supabase Admin API (จัดการ hash เอง) — ค่าเดิม "test1234", บังคับเปลี่ยนครั้งแรก
- เก็บ raw CSV backup ก่อน transform
- agingMonths ไม่ import (computed)
- **รัน migration กับ Supabase ผ่าน DIRECT_URL** (port 5432) ไม่ใช่ pooler — เพราะเป็น bulk insert จำนวนมาก / แบ่ง batch (เช่น 500 แถว/ครั้ง) กัน timeout
- **ไฟล์แนบเดิม:** column `เอกสารแนบ`/`เอกสารปิดงาน` ในเฟสนี้ **ไม่ migrate** (ปล่อย array ว่าง) — เพราะยังไม่จัดการไฟล์แนบ ค่อยทำเมื่อเลือก storage provider ภายหลัง

---

## 11. Mock/Seed Data

`prisma/seed.ts`:
- **Users จริง 55 คน จากตาราง Account** (migrate-users) — สร้าง Supabase auth user (email+password เดิม) ผ่าน Admin API + public.User (role จาก Level, แผนก 7 ค่า, authUserId sync) / ถ้าไม่มี CSV → สร้าง user ตัวอย่างครอบทุก role+แผนก
- ถ้ามี CSV จริง → run migration ทั้ง 4 ตาราง / ถ้าไม่มี → generate ≥50 งานสมจริง (เลขงาน format เดิม, กระจาย 5 แผนก ไม่เท่ากัน, aging ครบทุกช่วง, ปี 2569 + ย้อนหลัง) + รายการเบิก 1-4/งาน + FieldTrip สำหรับงานซ่อม/บำรุง
- 4 built-in templates: PR, PO, ใบเบิกพัสดุ, ใบรับ-คืนพัสดุ

---

## 12. Build Order (ทำทีละ phase — verify ก่อนไปต่อ)

**Phase 0 — Setup**
Next.js + TS + Tailwind + shadcn/ui + Prisma + ESLint/Prettier. สร้าง Supabase project (หรือใช้ที่มี) → ตั้ง `DATABASE_URL` (pooler 6543) + `DIRECT_URL` (5432) ใน `.env.local`. ทดสอบ `prisma db push` เชื่อม Supabase ได้. `.env.example` + `npm run build` ผ่าน. → commit + push GitHub (เชื่อม Vercel project)

**Phase 1 — Schema + Auth foundation**
Prisma schema ครบ (§4) + migrate + seed users (auth user ผ่าน Supabase Admin API + public.User sync). Supabase Auth setup (ปิด self-signup) + login page (email หรือรหัสพนักงาน) + middleware ตรวจ session + helper getSessionUser() (อ่าน supabase session → join User). → verify: login ด้วย email และรหัสพนักงานได้ทุก role

**Phase 2 — Design system + Layout**
tokens (tailwind config) + format-thai + enums. Sidebar+Topbar (collapsible, account info, logout). StatusBadge/StageBadge/AgingCell/MetricCard. → verify: layout + เปลี่ยนหน้าได้

**Phase 3 — RBAC + access layer**
`lib/access.ts` + enforce ใน API + middleware. → verify: ช่างเห็นเฉพาะแผนกตน (test ทั้ง 3 role)

**Phase 4 — Jobs CRUD + ติดตามงาน**
API jobs (scoped) + TanStack table + filter toggle + JobDetailSheet (accordion) + ProcurementList (one-to-many, conditional date) + vehicle fields conditional + FieldTrip list (การออกปฏิบัติงาน, เลือกผู้ออกจากรายชื่อพนักงาน). → verify: scope + แก้รายการเบิก + ยอดรวม + เพิ่ม field trip

**Phase 5 — ลงทะเบียนงานใหม่**
ฟอร์ม + เลขงานเช็คซ้ำ + modal preview→ยืนยัน + audit log. → verify: flow ครบ + กันเลขซ้ำ

**Phase 6 — Dashboard**
metric cards + dept summary table + pie + งานค้าง — scoped + computed aging. → verify: ตัวเลขถูกตาม role

**Phase 7 — Approvals**
queue + อนุมัติ/ไม่อนุมัติ + audit. → verify: เฉพาะ supervisor + status เปลี่ยนถูก

**Phase 8 — Document system**
template library + TipTap editor + merge field + 4 built-in templates + PDF (TH Sarabun New) + numbering PR-2569-xxxxx. → verify: สร้างเอกสารจากงาน + merge + export PDF ฟอนต์ไทยถูก

**Phase 9 — History + Settings + User mgmt + Storage**
ประวัติ (เสร็จ/ยกเลิก) + โปรไฟล์ + จัดการผู้ใช้ (Admin: สร้าง/แก้/ปิด user, กำหนด role+แผนก). เขียน `lib/storage.ts` (interface + Supabase impl) + wire upload จริงในหน้าที่มีไฟล์แนบ ผ่าน signed URL. → verify: upload/ดู/ลบไฟล์ได้

**Phase 10 — Data migration + polish**
migration scripts ครบ 4 ตาราง (users→jobs→procurement→fieldtrips ตามลำดับ FK) + รัน import จริง + รายงาน orphan + e2e พื้นฐาน + empty/loading/error ครบ + responsive + a11y. → verify: import 4 ตารางสำเร็จ + ความสัมพันธ์ถูก + รายงาน orphan/error

**Phase 11 — Deploy (Vercel + Supabase)**
- ตั้ง env vars ทั้งหมดใน Vercel project settings (§2.1) — แยก Preview/Production
- ตั้ง Vercel build command ให้รัน `prisma generate` ก่อน build (postinstall hook หรือ build command)
- รัน `prisma migrate deploy` กับ Supabase production DB (ใช้ DIRECT_URL)
- เปิด RLS ทุกตาราง + default deny (§6.1)
- README: setup, env, migrate, seed, deploy + security checklist (เปลี่ยน password demo, hash, rate limit, เตรียม AD/SSO)
- → verify: deploy บน Vercel เปิดใช้งานจริงได้ + login + ข้อมูลจาก Supabase แสดงถูก

> **Vercel + Prisma gotchas:** (1) ต้องมี `prisma generate` ใน build (Vercel cache node_modules ทำให้ client เก่า) — ใส่ `"postinstall": "prisma generate"` ใน package.json (2) ใช้ pooler URL เป็น DATABASE_URL เสมอบน Vercel (3) connection_limit=1 ต่อ serverless function

---

## 13. ข้อกำหนดคุณภาพ

- TypeScript strict, ไม่มี `any` / zod validate ทุก input (client+server)
- ทุก mutation → AuditLog / ทุก list endpoint → apply scope
- เลขงาน + documentNo: unique constraint ที่ DB (ด่านสุดท้ายกัน race)
- เอกสาร ISSUED = immutable (void แล้วออกใหม่เท่านั้น)
- a11y: keyboard nav, aria labels, focus ring / responsive ครบ
- ห้าม commit secret / password demo มี TODO ชัดเจน

---

## 14. ไฟล์อ้างอิงแนบ (วางใน repo ตอนเริ่ม)
จำเป็นเฉพาะ **Phase 10 (Data Migration)** — การ build หน้าจอ/logic (Phase 0-9) ใช้ spec นี้ได้ครบโดยไม่ต้องพึ่งไฟล์อื่น:
- `migration_mapping.md` — mapping ตารางงาน 27 cols
- `migration_mapping_2.md` — mapping ตารางเบิก 14 cols
- `migration_mapping_3.md` — mapping ตาราง User (Account) 10 cols + ออกปฏิบัติงาน 8 cols
- `migration_config.json` — enum จริง (56 ประเภทงาน, 37 หน่วยงาน) + status map
- `Account_-_งาน_กบค.csv`, `Account_-_เบิกอะไหล่.csv`, `Account_-_Account.csv`, `Account_-_การออกปฏิบัติงาน.csv` — ข้อมูลต้นฉบับ 4 ตาราง
- (optional) `demo_prompt.md` — รายละเอียด UI/UX เพิ่มเติมเชิงภาพ ถ้าต้องการ reference

> เริ่มที่ Phase 0 และอัปเดต PROGRESS.md ทุกครั้งที่จบ phase
