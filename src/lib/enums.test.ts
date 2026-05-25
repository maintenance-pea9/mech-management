import { describe, expect, test } from "vitest";

import {
  departmentOptions,
  getDepartmentLabel,
  getRoleLabel,
  getStageLabel,
  getStatusLabel,
  jobStatusOptions,
  pendingStageOptions,
} from "./enums";

describe("enum helpers", () => {
  test("returns Thai labels for core user and job enums", () => {
    expect(getRoleLabel("SUPERVISOR")).toBe("ผู้บริหาร/ผู้อนุมัติ");
    expect(getDepartmentLabel("PSC")).toBe("ผซค.");
    expect(getStatusLabel("PENDING_APPROVAL_CLOSE")).toBe(
      "ขออนุมัติปิดงาน",
    );
    expect(getStageLabel("SOURCING")).toBe("จัดหาอะไหล่");
  });

  test("keeps selectable options in the spec-defined order", () => {
    expect(departmentOptions.map((item) => item.value)).toEqual([
      "PSK1",
      "PSK2",
      "PSC",
      "PTC",
      "PPJ",
    ]);
    expect(jobStatusOptions.map((item) => item.value)).toEqual([
      "IN_PROGRESS",
      "PENDING_APPROVAL_CLOSE",
      "PENDING_APPROVAL_CANCEL",
      "CLOSED",
      "CANCELLED",
    ]);
    expect(pendingStageOptions.map((item) => item.value)).toEqual([
      "REVIEW",
      "SOURCING",
      "WAITING",
      "IN_PROGRESS",
      "CLOSING",
    ]);
  });
});
