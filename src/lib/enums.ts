import type {
  Department,
  DocStatus,
  JobStatus,
  PendingStage,
  ProcurementType,
  UserDepartment,
  UserRole,
} from "@prisma/client";

export type EnumOption<T extends string> = {
  value: T;
  label: string;
};

export const roleLabels = {
  ADMIN: "ผู้ดูแลระบบ",
  SUPERVISOR: "ผู้บริหาร/ผู้อนุมัติ",
  TECHNICIAN: "ช่างผู้ปฏิบัติงาน",
} satisfies Record<UserRole, string>;

export const departmentLabels = {
  PSK1: "ผซก.1",
  PSK2: "ผซก.2",
  PSC: "ผซค.",
  PTC: "ผทค.",
  PPJ: "ผพจ.",
} satisfies Record<Department, string>;

export const userDepartmentLabels = {
  ...departmentLabels,
  PJS: "ผจส.",
  KBC: "กบค.",
} satisfies Record<UserDepartment, string>;

export const jobStatusLabels = {
  IN_PROGRESS: "ระหว่างดำเนินการ",
  PENDING_APPROVAL_CLOSE: "ขออนุมัติปิดงาน",
  PENDING_APPROVAL_CANCEL: "ขออนุมัติยกเลิกเลขงาน",
  CLOSED: "ปิดงาน",
  CANCELLED: "ยกเลิกเลขงาน",
} satisfies Record<JobStatus, string>;

export const pendingStageLabels = {
  REVIEW: "ตรวจสอบรายละเอียด",
  SOURCING: "จัดหาอะไหล่",
  WAITING: "รอดำเนินการ",
  IN_PROGRESS: "ดำเนินการ",
  CLOSING: "ปิดงาน",
} satisfies Record<PendingStage, string>;

export const procurementTypeLabels = {
  STOCK: "เบิกคลัง",
  PURCHASE: "จัดซื้อ",
  HIRE: "จัดจ้าง",
} satisfies Record<ProcurementType, string>;

export const docStatusLabels = {
  DRAFT: "ฉบับร่าง",
  PENDING_SIGN: "รอลงนาม",
  SIGNED: "ลงนามแล้ว",
  ISSUED: "ออกเอกสารแล้ว",
  VOID: "ยกเลิกเอกสาร",
} satisfies Record<DocStatus, string>;

export const roleOptions = toOptions(roleLabels, [
  "ADMIN",
  "SUPERVISOR",
  "TECHNICIAN",
]);

export const departmentOptions = toOptions(departmentLabels, [
  "PSK1",
  "PSK2",
  "PSC",
  "PTC",
  "PPJ",
]);

export const userDepartmentOptions = toOptions(userDepartmentLabels, [
  "PSK1",
  "PSK2",
  "PSC",
  "PTC",
  "PPJ",
  "PJS",
  "KBC",
]);

export const jobStatusOptions = toOptions(jobStatusLabels, [
  "IN_PROGRESS",
  "PENDING_APPROVAL_CLOSE",
  "PENDING_APPROVAL_CANCEL",
  "CLOSED",
  "CANCELLED",
]);

export const pendingStageOptions = toOptions(pendingStageLabels, [
  "REVIEW",
  "SOURCING",
  "WAITING",
  "IN_PROGRESS",
  "CLOSING",
]);

export function getRoleLabel(role: UserRole) {
  return roleLabels[role];
}

export function getDepartmentLabel(department: UserDepartment | Department) {
  return userDepartmentLabels[department as UserDepartment];
}

export function getStatusLabel(status: JobStatus) {
  return jobStatusLabels[status];
}

export function getStageLabel(stage: PendingStage) {
  return pendingStageLabels[stage];
}

function toOptions<T extends string>(
  labels: Record<T, string>,
  values: readonly T[],
): EnumOption<T>[] {
  return values.map((value) => ({ value, label: labels[value] }));
}
