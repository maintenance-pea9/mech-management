# Migration Mapping — AppSheet (เดิม) → Web App (ใหม่)
## ระบบบริหารจัดการงานเครื่องกล กบค. PEA

> อ้างอิงจากไฟล์จริง `Account_-_งาน_กบค.csv` — **3,506 records, 27 columns**
> เอกสารนี้ map ทุก column ของระบบเดิมเข้ากับ data model ของ web app ใหม่ เพื่อเตรียม migration ให้ตรงที่สุด

---

## 🔴 สิ่งสำคัญที่ค้นพบจากข้อมูลจริง (ต้องปรับ spec เดิม)

ก่อน mapping — มี 5 จุดที่ข้อมูลจริงต่างจาก data model ที่ออกแบบไว้ก่อนหน้า **ต้องแก้ก่อน migrate**:

### 1. แผนกมีแค่ 5 ไม่ใช่ 6
ข้อมูลจริงในคอลัมน์ "แผนก" มีแค่: **ผซค., ผทค., ผซก.1, ผซก.2, ผพจ.** — **ไม่มี ผจส.**
→ ผจส. คือ Admin ที่ลงทะเบียนงาน (ไม่ใช่แผนกผู้รับงาน) สอดคล้องกับ role spec เดิม แต่ต้องเข้าใจว่า `assignedDept` มีได้แค่ 5 ค่า

### 2. มี 2 ระบบสถานะที่แยกกัน (สำคัญมาก)
ระบบเดิมแยกเป็น **2 column ที่ทำงานคู่กัน**:
- **"สถานะ" (status)** — สถานะ workflow หลัก 5 ค่า: `ระหว่างดำเนินการ`, `ขออนุมัติปิดงาน`, `ขออนุมัติยกเลิกเลขงาน`, `ปิดงาน`, `ยกเลิกเลขงาน`
- **"ประเภทงานค้าง" (pending stage)** — ขั้นตอนย่อยของงานที่ยังค้าง 5 ค่า: `ตรวจสอบรายละเอียด`, `รอดำเนินการ`, `จัดหาอะไหล่ (เบิก, จัดซื้อ/จ้าง, ส่งมอบ)`, `ดำเนินการ`, `ปิดงาน (ค่าใช้จ่าย/ประวัติ/แจ้งงานเสร็จ)`

→ **5 การ์ดสถิติบน Dashboard (ตรวจสอบรายละเอียด / จัดหาอะไหล่ / รอดำเนินการ / ระหว่างดำเนินการ / ปิดงาน) มาจาก "ประเภทงานค้าง" ไม่ใช่ "สถานะ"** — ต้องเก็บทั้ง 2 field แยกกัน

### 3. เลขงานเป็น format เดิม "9/E xxxx/yy" ไม่ใช่ "MW-2568-xxxxx"
ตัวอย่างจริง: `9/E 4185/66`, `9/E 0368/67` (66/67 = ปี พ.ศ. 2566/2567 สองหลักท้าย)
→ **ห้ามแปลงเลขงานเดิม** — ต้องเก็บไว้ตามเดิมเพื่อ traceability งานเก่าจะใช้ format เดิม งานใหม่ค่อยใช้ format ใหม่ (หรือใช้ format เดิมต่อเพื่อความต่อเนื่อง — แนะนำคุยกับ กบค.)

### 4. วันที่มี 2 format ปนกัน
- `วันที่รับงาน`: `15/9/2023` (D/M/YYYY ค.ศ.)
- `แก้ไขข้อมูลล่าสุด`: `11/19/2025 11:02:09` (M/D/YYYY ค.ศ. + เวลา — format อเมริกัน)
→ **ต้อง parse แยก format** ตอน migrate ระวังสลับ วัน/เดือน

### 5. ประเภทงานมี 56 ประเภท (เป็น master data)
"ประเภทงาน" มีถึง 56 ค่า เช่น "ซ่อมรถเครนพิกัด 16 ตันขึ้นไป", "ตรวจสภาพและบำรุงรักษา"
→ ต้องทำเป็น **master table / dropdown** ไม่ใช่ free text และมีบางค่าพิมพ์ผิด (เช่น "จัดซื้้อ" ซ้ำ ้) ต้อง clean ก่อน

---

## 📋 ตาราง Mapping ครบ 27 Columns

| # | Column เดิม (CSV) | Field ใหม่ (camelCase) | Type | Null% | หมายเหตุ / การแปลง |
|---|---|---|---|---|---|
| 1 | เลขงาน | `jobNo` | string | 0.2% | **Primary key เชิงธุรกิจ** เก็บ format เดิม "9/E 4185/66" |
| 2 | แผนก | `assignedDept` | enum(5) | 0.2% | ผซค./ผทค./ผซก.1/ผซก.2/ผพจ. |
| 3 | สถานะ | `status` | enum(5) | 0.2% | workflow หลัก (ดู mapping ด้านล่าง) |
| 4 | รายละเอียด | `description` | text | 0.2% | รายละเอียดงาน |
| 5 | เอกสารแนบ | `attachments` | string[] | 20.9% | path ไฟล์เดิม — ต้อง migrate ไฟล์จริงด้วย (ดูหมายเหตุ) |
| 6 | ผู้ส่งงาน | `requesterUnit` | string | 0.3% | **หน่วยงานภายนอก** (กฟก.3, กฟน.2...) ไม่ใช่แผนกใน กบค. |
| 7 | วันที่รับงาน | `receivedDate` | date | 0.2% | parse D/M/YYYY → ISO |
| 8 | ผู้รับผิดชอบงาน | `assigneeName` | string | 55.2% | ชื่อผู้รับผิดชอบ (ว่างได้ — ยังไม่มอบหมาย) |
| 9 | ระยะเวลางานค้าง (เดือน) | `agingMonths` | number | 0.4% | **computed** — ควรคำนวณ runtime ไม่ migrate ค่าตายตัว |
| 10 | ประเภทงานค้าง | `pendingStage` | enum(5) | 0.8% | **ขั้นตอนย่อย** → ใช้ทำ 5 การ์ด Dashboard |
| 11 | รายละเอียดงานค้าง | `pendingDetail` | text | 44.2% | หมายเหตุของขั้นตอนที่ค้าง |
| 12 | ยี่ห้อ/รุ่น | `assetBrandModel` | string | 73.3% | ยี่ห้อ/รุ่นเครื่องจักร |
| 13 | ทะเบียน | `assetPlateNo` | string | 52.8% | ทะเบียนรถ/เครื่องจักร |
| 14 | ผู้ปฏิบัติงาน | `operators` | string | 92.8% | ทีมช่างที่ออกหน้างาน |
| 15 | สถานที่ปฏิบัติงาน | `workLocation` | string | 70.9% | สถานที่ซ่อม |
| 16 | ช่วงเวลาปฏิบัติงานซ่อม | `workPeriod` | string | 83.0% | ช่วงเวลาที่ซ่อม |
| 17 | วันที่ออกปฏิบัติงาน | `departureDate` | date | 99.9% | เกือบว่างทั้งหมด — พิจารณาตัดทิ้ง |
| 18 | วันที่กลับจากปฏิบัติงาน | `returnDate` | date | 99.9% | เกือบว่างทั้งหมด — พิจารณาตัดทิ้ง |
| 19 | ผู้อนุมัติ | `approverName` | string | 16.1% | ชื่อผู้อนุมัติ |
| 20 | เลขที่ใบแจ้งงานเสร็จ/เลขที่ใบส่งของ | `completionDocNo` | string | 22.9% | เลขเอกสารปิดงาน |
| 21 | เอกสารปิดงาน | `closingDocuments` | string[] | 70.0% | path ไฟล์ปิดงาน |
| 22 | วันที่ปิดงาน | `closedDate` | date | 12.5% | parse D/M/YYYY → ISO |
| 23 | เหตุผลที่ขอยกเลิก | `cancellationReason` | text | 91.6% | เหตุผลขอยกเลิก |
| 24 | เหตุผลที่ไม่อนุมัติ | `rejectionReason` | text | 99.9% | เหตุผลไม่อนุมัติ |
| 25 | หมายเหตุ | `note` | text | 87.4% | หมายเหตุทั่วไป |
| 26 | แก้ไขข้อมูลล่าสุด | `updatedAt` | datetime | 4.7% | parse M/D/YYYY HH:mm:ss → ISO |
| 27 | ประเภทงาน | `jobType` | enum(56) | 19.5% | master data — ทำ dropdown + clean ค่าซ้ำ |

---

## 🔄 Status Mapping (2 ระบบ → enum ใหม่)

### "สถานะ" (column 3) → `status`
```typescript
const STATUS_MAP = {
  "ระหว่างดำเนินการ":        "IN_PROGRESS",
  "ขออนุมัติปิดงาน":          "PENDING_APPROVAL_CLOSE",
  "ขออนุมัติยกเลิกเลขงาน":    "PENDING_APPROVAL_CANCEL",
  "ปิดงาน":                  "CLOSED",
  "ยกเลิกเลขงาน":            "CANCELLED",
};
```

### "ประเภทงานค้าง" (column 10) → `pendingStage`
```typescript
const PENDING_STAGE_MAP = {
  "ตรวจสอบรายละเอียด":                          "REVIEW",
  "รอดำเนินการ":                                "WAITING",
  "จัดหาอะไหล่ (เบิก, จัดซื้อ/จ้าง, ส่งมอบ)":      "SOURCING",
  "ดำเนินการ":                                  "IN_PROGRESS",
  "ปิดงาน (ค่าใช้จ่าย/ประวัติ/แจ้งงานเสร็จ)":      "CLOSING",
};
```

→ **5 การ์ด Dashboard นับจาก `pendingStage`** (REVIEW / SOURCING / WAITING / IN_PROGRESS / CLOSING)
→ `status` ใช้คุม workflow การอนุมัติ (ปุ่ม อนุมัติ/ยกเลิก)

---

## 🗂️ ข้อสังเกตเรื่องค่าใช้จ่าย (Expenses)

⚠️ **CSV เดิมไม่มี column ค่าวัสดุ/อะไหล่/ค่าจ้าง แบบ structured** — มีแค่ `completionDocNo` (เลขใบส่งของ) และ `closingDocuments` (ไฟล์แนบ)

→ ระบบเดิมเก็บค่าใช้จ่ายเป็น **ไฟล์เอกสารแนบ** ไม่ใช่ข้อมูลที่ query ได้
→ ฟีเจอร์ "Dynamic expense list" ในระบบใหม่ (ที่ออกแบบไว้) จะเป็น**ของใหม่ที่ไม่มีใน legacy data** — งานเก่าที่ migrate มาจะมี expense list ว่าง ต้องสื่อสารกับ กบค. ว่าจะ backfill หรือเริ่มเก็บเฉพาะงานใหม่

---

## 📐 TypeScript Type ใหม่ (ปรับให้ตรง legacy)

```typescript
export type Department = "ผซค." | "ผทค." | "ผซก.1" | "ผซก.2" | "ผพจ.";

export type JobStatus =
  | "IN_PROGRESS"
  | "PENDING_APPROVAL_CLOSE"
  | "PENDING_APPROVAL_CANCEL"
  | "CLOSED"
  | "CANCELLED";

export type PendingStage =
  | "REVIEW" | "WAITING" | "SOURCING" | "IN_PROGRESS" | "CLOSING";

export interface Job {
  // Identity
  jobNo: string;                  // "9/E 4185/66" — เก็บ format เดิม
  jobType: string;                // 1 ใน 56 ประเภท (master data)

  // Ownership
  assignedDept: Department;       // แผนกผู้รับงาน (5 แผนก)
  requesterUnit: string;          // หน่วยงานผู้ส่งงาน (ภายนอก กบค.)
  assigneeName?: string;          // ผู้รับผิดชอบ (55% ว่าง)
  operators?: string;             // ทีมช่าง

  // Status (2 มิติ)
  status: JobStatus;              // workflow หลัก
  pendingStage?: PendingStage;    // ขั้นตอนย่อย (ใช้ทำ Dashboard cards)

  // Content
  description: string;
  pendingDetail?: string;
  note?: string;

  // Asset
  assetBrandModel?: string;
  assetPlateNo?: string;
  workLocation?: string;
  workPeriod?: string;

  // Dates (ISO — แปลงจาก legacy format)
  receivedDate: string;           // วันที่รับงาน
  closedDate?: string;
  departureDate?: string;         // 99.9% ว่าง — อาจตัด
  returnDate?: string;            // 99.9% ว่าง — อาจตัด
  updatedAt: string;

  // Approval
  approverName?: string;
  cancellationReason?: string;
  rejectionReason?: string;

  // Documents
  completionDocNo?: string;
  attachments: string[];          // path ไฟล์เดิม
  closingDocuments: string[];

  // Computed (ไม่ migrate ค่า — คำนวณ runtime)
  agingMonths: number;            // จาก receivedDate ถึงวันนี้

  // ใหม่ — ไม่มีใน legacy
  expenses: Expense[];            // เริ่มว่างสำหรับงานเก่า
}
```

---

## ⚙️ คำแนะนำการ Migrate (ขั้นตอนปฏิบัติ)

1. **Clean ก่อน import:**
   - แก้คำพิมพ์ผิดใน `ประเภทงาน` (เช่น "จัดซื้้อ" → "จัดซื้อ") — ทำ mapping table
   - drop 4-5 records ที่ `jobNo` ว่าง (0.2%)

2. **Parse วันที่แยก format:**
   - `receivedDate`, `closedDate`: `D/M/YYYY`
   - `updatedAt`: `M/D/YYYY HH:mm:ss` (ระวัง — เดือนมาก่อน)

3. **ไฟล์แนบ:** column `เอกสารแนบ`/`เอกสารปิดงาน` เก็บแค่ path เดิม (`งาน_กบค._Files_/...pdf`) — ต้อง migrate ไฟล์จริงจาก AppSheet storage แยกต่างหาก แล้ว update path

4. **อย่าคำนวณ `agingMonths` ตอน import** — เก็บเป็น computed field คำนวณจาก `receivedDate` ทุกครั้งที่ query (ค่าใน CSV จะ outdated ทันที)

5. **ตั้ง mapping master data** ของ `jobType` (56 ค่า) และ `requesterUnit` (หน่วยงานภายนอก) เป็นตารางอ้างอิง

6. **เก็บ raw CSV ต้นฉบับไว้** เป็น backup ก่อน transform เสมอ
