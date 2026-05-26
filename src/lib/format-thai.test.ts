import { describe, expect, test } from "vitest";

import {
  calculateAgingMonths,
  formatThaiDate,
  formatTHB,
  getAgingBucket,
} from "./format-thai";

describe("Thai formatting helpers", () => {
  test("formats dates with Buddhist Era years", () => {
    expect(formatThaiDate(new Date("2026-05-15T00:00:00.000Z"))).toBe(
      "15 พ.ค. 2569",
    );
  });

  test("formats Thai baht with tabular decimal precision", () => {
    expect(formatTHB(1234567.5)).toBe("฿1,234,567.50");
  });

  test("calculates full aging months from received date", () => {
    expect(
      calculateAgingMonths(
        new Date("2025-12-25T00:00:00.000Z"),
        new Date("2026-05-25T00:00:00.000Z"),
      ),
    ).toBe(5);
  });

  test("maps aging months to visual severity buckets", () => {
    expect(getAgingBucket(2).tone).toBe("fresh");
    expect(getAgingBucket(4).tone).toBe("mid");
    expect(getAgingBucket(8).tone).toBe("warn");
    expect(getAgingBucket(13).tone).toBe("crit");
  });
});
