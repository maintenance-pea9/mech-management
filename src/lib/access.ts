import type {
  Department,
  Prisma,
  UserDepartment,
  UserRole,
} from "@prisma/client";

export type AccessUser = {
  role: UserRole;
  department: UserDepartment;
};

export type AccessJob = {
  assignedDept: Department;
};

const workDepartments = new Set<UserDepartment>([
  "PSK1",
  "PSK2",
  "PSC",
  "PTC",
  "PPJ",
]);

const commonProtectedPathPrefixes = [
  "/dashboard",
  "/tasks",
  "/documents",
  "/history",
  "/settings",
  "/forbidden",
] as const;

export const access = {
  jobScope(user: AccessUser): Prisma.JobWhereInput {
    if (user.role === "ADMIN" || user.role === "SUPERVISOR") {
      return {};
    }

    if (workDepartments.has(user.department)) {
      return { assignedDept: user.department as Department };
    }

    return { id: "__none__" };
  },

  canEditJob(user: AccessUser, job: AccessJob) {
    if (user.role === "ADMIN") {
      return true;
    }

    if (user.role === "SUPERVISOR") {
      return false;
    }

    return job.assignedDept === user.department;
  },

  canRegisterJob(user: AccessUser) {
    return user.role === "ADMIN";
  },

  canApprove(user: AccessUser) {
    return user.role === "SUPERVISOR";
  },

  canEditVehicleInfo(user: AccessUser, job: AccessJob) {
    return access.canEditJob(user, job);
  },

  canAccessPath(user: AccessUser, pathname: string) {
    const normalizedPath = normalizePath(pathname);

    if (matchesPathPrefix(normalizedPath, "/tasks/new")) {
      return access.canRegisterJob(user);
    }

    if (matchesPathPrefix(normalizedPath, "/approvals")) {
      return access.canApprove(user);
    }

    return commonProtectedPathPrefixes.some((prefix) =>
      matchesPathPrefix(normalizedPath, prefix),
    );
  },
};

export function isProtectedAppPath(pathname: string) {
  const normalizedPath = normalizePath(pathname);

  return (
    matchesPathPrefix(normalizedPath, "/approvals") ||
    commonProtectedPathPrefixes.some((prefix) =>
      matchesPathPrefix(normalizedPath, prefix),
    )
  );
}

function normalizePath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }

  return pathname;
}

function matchesPathPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}
