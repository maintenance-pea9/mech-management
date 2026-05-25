import type { Department, UserDepartment, UserRole } from "@prisma/client";
import { describe, expect, test } from "vitest";

import {
  access,
  isProtectedAppPath,
  type AccessJob,
  type AccessUser,
} from "./access";

function user(role: UserRole, department: UserDepartment): AccessUser {
  return { role, department };
}

function job(assignedDept: Department): AccessJob {
  return { assignedDept };
}

describe("access policy", () => {
  test("scopes jobs by role and technician department", () => {
    expect(access.jobScope(user("ADMIN", "KBC"))).toEqual({});
    expect(access.jobScope(user("SUPERVISOR", "KBC"))).toEqual({});
    expect(access.jobScope(user("TECHNICIAN", "PSK1"))).toEqual({
      assignedDept: "PSK1",
    });
    expect(access.jobScope(user("TECHNICIAN", "PJS"))).toEqual({
      id: "__none__",
    });
    expect(access.jobScope(user("TECHNICIAN", "KBC"))).toEqual({
      id: "__none__",
    });
  });

  test("allows job editing only for admin or owning technicians", () => {
    expect(access.canEditJob(user("ADMIN", "KBC"), job("PPJ"))).toBe(true);
    expect(access.canEditJob(user("SUPERVISOR", "KBC"), job("PPJ"))).toBe(
      false,
    );
    expect(access.canEditJob(user("TECHNICIAN", "PSK2"), job("PSK2"))).toBe(
      true,
    );
    expect(access.canEditJob(user("TECHNICIAN", "PSK2"), job("PSC"))).toBe(
      false,
    );
    expect(access.canEditJob(user("TECHNICIAN", "PJS"), job("PSK1"))).toBe(
      false,
    );
  });

  test("keeps register, approval, and vehicle permissions role-specific", () => {
    const admin = user("ADMIN", "PJS");
    const supervisor = user("SUPERVISOR", "KBC");
    const technician = user("TECHNICIAN", "PTC");
    const technicianJob = job("PTC");

    expect(access.canRegisterJob(admin)).toBe(true);
    expect(access.canRegisterJob(supervisor)).toBe(false);
    expect(access.canRegisterJob(technician)).toBe(false);

    expect(access.canApprove(admin)).toBe(false);
    expect(access.canApprove(supervisor)).toBe(true);
    expect(access.canApprove(technician)).toBe(false);

    expect(access.canEditVehicleInfo(admin, job("PSK1"))).toBe(true);
    expect(access.canEditVehicleInfo(supervisor, job("PSK1"))).toBe(false);
    expect(access.canEditVehicleInfo(technician, technicianJob)).toBe(true);
  });

  test("applies route access consistently for current app paths", () => {
    const admin = user("ADMIN", "PJS");
    const supervisor = user("SUPERVISOR", "KBC");
    const technician = user("TECHNICIAN", "PSC");

    expect(access.canAccessPath(admin, "/tasks/new")).toBe(true);
    expect(access.canAccessPath(supervisor, "/tasks/new")).toBe(false);
    expect(access.canAccessPath(technician, "/tasks/new")).toBe(false);

    expect(access.canAccessPath(admin, "/approvals")).toBe(false);
    expect(access.canAccessPath(supervisor, "/approvals")).toBe(true);
    expect(access.canAccessPath(technician, "/approvals")).toBe(false);

    for (const allowedPath of [
      "/dashboard",
      "/tasks",
      "/tasks/abc",
      "/documents",
      "/documents/templates",
      "/history/completed",
      "/settings",
      "/forbidden",
    ]) {
      expect(access.canAccessPath(admin, allowedPath)).toBe(true);
      expect(access.canAccessPath(supervisor, allowedPath)).toBe(true);
      expect(access.canAccessPath(technician, allowedPath)).toBe(true);
    }
  });

  test("identifies app paths that middleware must protect", () => {
    expect(isProtectedAppPath("/dashboard")).toBe(true);
    expect(isProtectedAppPath("/tasks/new")).toBe(true);
    expect(isProtectedAppPath("/approvals")).toBe(true);
    expect(isProtectedAppPath("/documents/templates")).toBe(true);
    expect(isProtectedAppPath("/history/cancelled")).toBe(true);
    expect(isProtectedAppPath("/settings")).toBe(true);
    expect(isProtectedAppPath("/forbidden")).toBe(true);
    expect(isProtectedAppPath("/login")).toBe(false);
  });
});
