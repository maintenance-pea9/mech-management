# Migration Mapping (3) — ตาราง Account (User) + การออกปฏิบัติงาน

> 2 ตารางเพิ่มเติมจากระบบเดิม
> - `Account_-_Account.csv` — **55 พนักงาน, 10 cols** → User login จริง
> - `Account_-_การออกปฏิบัติงาน.csv` — **149 records, 8 cols** → field trip log

---

## 🔴 ประเด็นสำคัญที่กระทบ spec

### 1. ตาราง Account = ระบบ login จริง (แทน mock users)
- login ด้วย **รหัสพนักงาน** (6 หลัก เช่น 299659) ไม่ใช่ username สมมติ
- `Level` → map เป็น role: **User(50) / Manager(4) / Admin(1) / SLA(1)**
- password เดิม plaintext "test1234" → **ต้อง hash ด้วย bcrypt ตอน migrate** (ห้ามเก็บ plaintext)
- ทุกคน Status=Activated

### 2. แผนกพนักงาน ≠ แผนกรับงาน (สำคัญ)
ตาราง Account มี **7 แผนก**: ผซก.1, ผซก.2, ผซค., ผทค., ผพจ., **ผจส., กบค.**
- 5 แผนกแรก = แผนกช่างที่รับงาน (ตรงกับ assignedDept ของงาน)
- **ผจส.** = ฝ่ายที่ลงทะเบียนงาน (Admin) — ไม่รับงานช่าง
- **กบค.** = ระดับกอง/ผู้บริหาร (Manager ส่วนใหญ่อยู่ที่นี่)
→ enum Department เดิม (5 ค่า) ต้องขยายเป็น **UserDepartment (7 ค่า)** สำหรับพนักงาน แต่ `Job.assignedDept` ยังคง 5 ค่าเหมือนเดิม

### 3. Level → Role mapping
```
Admin   → ADMIN
Manager → SUPERVISOR    (ผู้บริหาร, ดูภาพรวม+อนุมัติ)
SLA     → SUPERVISOR    (น่าจะเป็นผู้ตรวจ SLA — ให้สิทธิ์ระดับดู; ยืนยันกับ กบค.)
User    → TECHNICIAN     (ช่าง/เจ้าหน้าที่ — scope ตามแผนกตน)
```
> **ต้องยืนยันกับ กบค.:** "SLA" คือ role อะไร และ Manager ที่สังกัด กบค. เห็นทุกแผนกใช่ไหม

### 4. department scope ปรับตามจริง
- TECHNICIAN (User) สังกัด 5 แผนกช่าง → เห็นงานแผนกตน (เหมือนเดิม)
- User ที่สังกัด **ผจส./กบค.** ไม่มีงานช่างของตัวเอง → ต้องนิยามว่าเห็นอะไร (น่าจะเห็นทุกแผนกแบบ read-only หรือตามที่ กบค. กำหนด)

---

## 📋 Mapping: ตาราง Account → User (10 cols)

| # | Column เดิม | Field ใหม่ | Type | หมายเหตุ |
|---|---|---|---|---|
| 1 | รหัสพนักงาน | `employeeId` | string @unique | **ใช้ login** (PK เชิงธุรกิจ) |
| 2 | ชื่อ-นามสกุล | `fullName` | string | |
| 3 | อีเมล | `email` | string? | |
| 4 | สังกัด | `affiliation` | string | ข้อความเต็ม "ผซก.1 กบค. ฝบร...." (เก็บ reference) |
| 5 | แผนก | `department` | UserDepartment(7) | แผนกพนักงาน |
| 6 | ตำแหน่ง | `position` | string | พชง.7, หผ., รก., นบท.8 ฯลฯ |
| 7 | รูปภาพ | `avatarUrl` | string? | (storage Phase 9) |
| 8 | Password | `password` | string | **hash bcrypt ตอน migrate** |
| 9 | Level | `role` | UserRole | map ตาม §3 |
| 10 | Status | `active` | boolean | Activated→true |

## 📋 Mapping: ตาราง การออกปฏิบัติงาน → FieldTrip (8 cols)

| # | Column เดิม | Field ใหม่ | Type | Null% | หมายเหตุ |
|---|---|---|---|---|---|
| 1 | ปฏิบัติงาน_ID | `id` | string | 0% | PK |
| 2 | เลขงาน | `jobNo` | string | 0% | **FK → Job.jobNo** |
| 3 | ครั้งที่ | `tripNo` | int | 0% | ครั้งที่ออก (1 งานออกได้หลายครั้ง) |
| 4 | ผู้ออกปฏิบัติงาน | `operatorIds` | string[] | 20% | **comma-separated รหัสพนักงาน** → array, FK→User.employeeId |
| 5 | วันที่ออกปฏิบัติงาน | `departureDate` | date | 3.3% | D/M/YYYY |
| 6 | วันที่กลับจากปฏิบัติงาน | `returnDate` | date | 3.3% | D/M/YYYY |
| 7 | สถานที่ปฏิบัติงาน | `location` | string? | 73% | |
| 8 | หมายเหตุ | `note` | string? | 96% | |

**ความสัมพันธ์:** Job 1 : หลาย FieldTrip (ผ่าน jobNo) / FieldTrip หลาย : หลาย User (ผ่าน operatorIds)
**เฉพาะงานที่ต้องออกหน้างาน** (ซ่อม/บำรุงรักษา) จึงมี FieldTrip — งานที่ทำในสำนักงานไม่มี

---

## 📐 Prisma Schema เพิ่ม/แก้

```prisma
// แผนกพนักงาน — 7 ค่า (ต่างจาก Job.assignedDept ที่มี 5)
enum UserDepartment { PSK1 PSK2 PSC PTC PPJ PJS KBC }
// ผจส.=PJS, กบค.=KBC เพิ่มจาก 5 แผนกช่าง

model User {
  id           String         @id @default(cuid())
  employeeId   String         @unique          // รหัสพนักงาน — ใช้ login
  password     String                          // bcrypt hash
  role         UserRole                         // จาก Level
  department   UserDepartment                   // แผนกพนักงาน (7)
  fullName     String
  email        String?
  position     String
  affiliation  String?
  avatarUrl    String?
  active       Boolean        @default(true)
  createdAt    DateTime       @default(now())
  auditLogs    AuditLog[]
}

model FieldTrip {
  id            String   @id @default(cuid())
  job           Job      @relation(fields: [jobNo], references: [jobNo])
  jobNo         String
  tripNo        Int      @default(1)
  operatorIds   String[] // รหัสพนักงานที่ออกปฏิบัติงาน (FK→User.employeeId)
  departureDate DateTime?
  returnDate    DateTime?
  location      String?
  note          String?
  createdAt     DateTime @default(now())

  @@index([jobNo])
}
// เพิ่มใน Job: fieldTrips FieldTrip[]
```

> **หมายเหตุ migrate:**
> - hash password ทุกแถวด้วย bcrypt (cost 10) — ค่าเดิม "test1234" → บังคับเปลี่ยนตอน login ครั้งแรก (เพิ่ม flag `mustChangePassword` ถ้าต้องการ)
> - `operatorIds` split comma → array, validate ว่า match User.employeeId (รายงานตัวที่ไม่ match)
> - FieldTrip.jobNo ต้อง match Job ที่มีอยู่
> - วันที่ D/M/YYYY
