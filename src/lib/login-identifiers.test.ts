import { describe, expect, test } from "vitest";

import {
  getLoginIdentifierType,
  normalizeLoginIdentifier,
} from "./login-identifiers";

describe("login identifiers", () => {
  test("treats numeric-only input as an employee ID", () => {
    expect(getLoginIdentifierType(" 299659 ")).toBe("employeeId");
  });

  test("treats email input as email after trimming and lowercasing", () => {
    expect(normalizeLoginIdentifier(" Potsawee.San@PEA.CO.TH ")).toEqual({
      type: "email",
      value: "potsawee.san@pea.co.th",
    });
  });

  test("rejects non-email text that is not numeric-only", () => {
    expect(() => normalizeLoginIdentifier("pea user")).toThrow(
      "invalid-login-identifier",
    );
  });
});
