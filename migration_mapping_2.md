# Migration Mapping (2) — ตารางเบิกอะไหล่/จัดซื้อ/จัดจ้าง

> ไฟล์: `Account_-_เบิกอะไหล่.csv` — **5,207 records, 14 columns**
> นี่คือตาราง **expense/procurement** ที่เชื่อมกับตารางงานหลักแบบ **1 งาน : หลายรายการ** (one-to-many) ผ่าน `เลขงาน`

---

## 🔴 การค้นพบสำคัญ (แก้ความเข้าใจผิดก่อนหน้า)

ก่อนหน้านี้เราสรุปว่า "ระบบเดิมไม่มี structured expense data — เก็บเป็นไฟล์แนบ" — **ข้อสรุปนั้นผิด** ตารางนี้คือ structured expense data จริง:

- **2,667 งาน** มีรายการเบิก รวม **5,207 รายการ** (เฉลี่ย 1.95 รายการ/งาน)
- **1,225 งาน** มีหลายรายการ (สูงสุด 14 รายการต่องาน)
- เชื่อมกับตารางงานหลักผ่าน `เลขงาน` (foreign key)

→ **ฟีเจอร์ "ค่าวัสดุ/อะไหล่/ค่าจ้าง" ใน Job Detail Sheet มีข้อมูลเดิมรองรับจริง** ไม่ใช่ฟีเจอร์ใหม่ที่เริ่มจากศูนย์ — งานเก่าที่ migrate จะมีรายการเบิกติดมาด้วย

→ ต้องแก้ Expense model ให้ตรงกับ 14 columns นี้ (เดิมเรากำหนด field มั่วไว้)

---

## 📋 Mapping 14 Columns → Expense (Procurement) Model

| # | Column เดิม | Field ใหม่ | Type | Null% | หมายเหตุ |
|---|---|---|---|---|---|
| 1 | ID | `id` | string | 1.8% | PK ของรายการเบิก |
| 2 | เลขงาน | `jobNo` | string | 1.7% | **FK → Job.jobNo** (เชื่อมงาน) |
| 3 | ลำดับ | `seq` | string | 30.5% | ลำดับรายการในงาน (ไม่ค่อยกรอก) |
| 4 | ชนิด | `type` | enum(3) | 1.7% | **เบิกคลัง / จัดซื้อ / จัดจ้าง** |
| 5 | วันที่เบิกอะไหล่ | `withdrawDate` | date | 55.7% | M/D/YYYY |
| 6 | ผู้ขาย/รับจ้าง | `vendor` | string | 45.2% | ชื่อผู้ขาย/ผู้รับจ้าง |
| 7 | วันที่อนุมัติจัดซื้อ/ว่าจ้าง | `approvedDate` | date | 45.2% | M/D/YYYY |
| 8 | วันที่ร้านส่งของ | `vendorDeliveredDate` | date | 46.2% | M/D/YYYY |
| 9 | เลขที่ใบสำคัญ | `invoiceNo` | string | 10.3% | เลขใบกำกับ/ใบสำคัญ |
| 10 | กำหนดส่งมอบ | `dueDate` | date | 41.3% | M/D/YYYY |
| 11 | จำนวนเงิน (รวมภาษี) | `amountInclVat` | number | 43.6% | บาท |
| 12 | จำนวนเงิน (ไม่รวมภาษี) | `amountExclVat` | number | 65.4% | บาท |
| 13 | จำนวนรายการ | `itemCount` | number | 2.2% | จำนวนชิ้น/รายการ |
| 14 | เอกสารแนบ | `attachments` | string[] | 62.7% | path ไฟล์ |

---

## 📐 TypeScript Model ใหม่ (แทน Expense เดิม)

```typescript
// ชนิดการเบิก — ค่าจริง 3 ค่า (ไม่ใช่ วัสดุ/อะไหล่/ค่าจ้าง ที่เดาไว้)
export type ProcurementType = "เบิกคลัง" | "จัดซื้อ" | "จัดจ้าง";

// 1 งาน มีได้หลาย ProcurementItem (one-to-many ผ่าน jobNo)
export interface ProcurementItem {
  id: string;
  jobNo: string;                  // FK → Job.jobNo
  seq?: string;                   // ลำดับ
  type: ProcurementType;          // เบิกคลัง / จัดซื้อ / จัดจ้าง
  vendor?: string;                // ผู้ขาย/รับจ้าง
  invoiceNo?: string;             // เลขที่ใบสำคัญ
  itemCount?: number;             // จำนวนรายการ
  amountInclVat?: number;         // จำนวนเงินรวมภาษี
  amountExclVat?: number;         // จำนวนเงินไม่รวมภาษี
  withdrawDate?: string;          // วันที่เบิกอะไหล่
  approvedDate?: string;          // วันที่อนุมัติจัดซื้อ/ว่าจ้าง
  vendorDeliveredDate?: string;   // วันที่ร้านส่งของ
  dueDate?: string;               // กำหนดส่งมอบ
  attachments: string[];
}
```

ใน `Job` เปลี่ยนจาก `expenses: Expense[]` เป็น:
```typescript
  procurementItems: ProcurementItem[];   // รายการเบิก/จัดซื้อ/จัดจ้าง (เชื่อม jobNo)
```

---

## 🔢 ข้อสังเกตข้อมูล (สำหรับ migrate)

1. **เงินรวมภาษีมีข้อมูลมากกว่า** (null 43.6%) เทียบไม่รวมภาษี (null 65.4%) → ใช้ `amountInclVat` เป็นหลักในการแสดงผล/รวมยอด
2. **field วันที่หลายตัว null สูง (45-55%)** เพราะแต่ละ ชนิด ใช้ field ต่างกัน:
   - "เบิกคลัง" → ใช้ withdrawDate (ไม่มีขั้นตอนจัดซื้อ)
   - "จัดซื้อ/จัดจ้าง" → ใช้ approvedDate, vendorDeliveredDate, dueDate
   → ใน UI ควรแสดง field ตาม ชนิด ที่เลือก (conditional)
3. **เลขที่ใบสำคัญ format หลากหลายมาก** (IV2400074, P2402/09, SI67/0177, 016_67) → เก็บเป็น string อิสระ ไม่ validate format
4. **คอลัมน์ "ลำดับ" บางแถวมีค่าเพี้ยน** (เป็นเลขงานหรือข้อความปนมา) → clean ตอน import
5. **ยอดรวมต่องาน** = SUM(amountInclVat) ของทุก ProcurementItem ที่ jobNo เดียวกัน
