import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Prisma, type UserDepartment, type UserRole } from "@prisma/client";
import { parse } from "csv-parse/sync";
import { config } from "dotenv";

import { getDb } from "../src/lib/db";
import { getSupabaseAdminClient } from "../src/lib/supabase/admin";

config({ path: ".env.local", override: true });
config();

type AccountCsvRow = {
  "รหัสพนักงาน": string;
  "ชื่อ-นามสกุล": string;
  "อีเมล": string;
  "สังกัด": string;
  "แผนก": string;
  "ตำแหน่ง": string;
  "รูปภาพ": string;
  Password: string;
  Level: string;
  Status: string;
};

type SeedUser = {
  employeeId: string;
  email: string;
  password: string;
  role: UserRole;
  department: UserDepartment;
  fullName: string;
  position: string;
  affiliation: string | null;
  avatarUrl: string | null;
  active: boolean;
};

type SupabaseAuthUser = {
  id: string;
  email?: string;
};

const accountCsvPath = join(
  process.cwd(),
  "database from google sheet (use with appsheet)",
  "Account - Account.csv",
);

const roleByLevel = {
  Admin: "ADMIN",
  Manager: "SUPERVISOR",
  SLA: "SUPERVISOR",
  User: "TECHNICIAN",
} satisfies Record<string, UserRole>;

const departmentByThaiName = {
  "ผซก.1": "PSK1",
  "ผซก.2": "PSK2",
  "ผซค.": "PSC",
  "ผทค.": "PTC",
  "ผพจ.": "PPJ",
  "ผจส.": "PJS",
  "กบค.": "KBC",
} satisfies Record<string, UserDepartment>;

function requireMappedValue<T extends string>(
  label: string,
  source: string,
  map: Record<string, T>,
) {
  const value = map[source.trim()];

  if (!value) {
    throw new Error(`Unknown ${label}: ${source}`);
  }

  return value;
}

function readAccountCsv() {
  const csv = readFileSync(accountCsvPath, "utf8");

  return parse(csv, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as AccountCsvRow[];
}

function toSeedUser(row: AccountCsvRow): SeedUser {
  const email = row["อีเมล"].trim().toLowerCase();
  const employeeId = row["รหัสพนักงาน"].trim();

  if (!employeeId || !email || !row.Password) {
    throw new Error(`Incomplete account row for ${employeeId || email}`);
  }

  return {
    employeeId,
    email,
    password: row.Password,
    role: requireMappedValue("Level", row.Level, roleByLevel),
    department: requireMappedValue(
      "department",
      row["แผนก"],
      departmentByThaiName,
    ),
    fullName: row["ชื่อ-นามสกุล"].trim(),
    position: row["ตำแหน่ง"].trim(),
    affiliation: row["สังกัด"].trim() || null,
    avatarUrl: row["รูปภาพ"].trim() || null,
    active: row.Status.trim().toLowerCase() === "activated",
  };
}

function assertUnique(seedUsers: SeedUser[]) {
  const employeeIds = new Set<string>();
  const emails = new Set<string>();

  for (const user of seedUsers) {
    if (employeeIds.has(user.employeeId)) {
      throw new Error(`Duplicate employeeId: ${user.employeeId}`);
    }

    if (emails.has(user.email)) {
      throw new Error(`Duplicate email: ${user.email}`);
    }

    employeeIds.add(user.employeeId);
    emails.add(user.email);
  }
}

async function listAuthUsersByEmail() {
  const supabase = getSupabaseAdminClient();
  const usersByEmail = new Map<string, SupabaseAuthUser>();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw error;
    }

    for (const user of data.users) {
      if (user.email) {
        usersByEmail.set(user.email.toLowerCase(), user);
      }
    }

    if (data.users.length < perPage) {
      break;
    }

    page += 1;
  }

  return usersByEmail;
}

async function ensureAuthUser(
  seedUser: SeedUser,
  usersByEmail: Map<string, SupabaseAuthUser>,
) {
  const existingUser = usersByEmail.get(seedUser.email);

  if (existingUser) {
    return { authUserId: existingUser.id, created: false };
  }

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.auth.admin.createUser({
    email: seedUser.email,
    password: seedUser.password,
    email_confirm: true,
    app_metadata: {
      employee_id: seedUser.employeeId,
    },
    user_metadata: {
      full_name: seedUser.fullName,
      employee_id: seedUser.employeeId,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already")) {
      const refreshedUsers = await listAuthUsersByEmail();
      const refreshedUser = refreshedUsers.get(seedUser.email);

      if (refreshedUser) {
        usersByEmail.set(seedUser.email, refreshedUser);
        return { authUserId: refreshedUser.id, created: false };
      }
    }

    throw error;
  }

  if (!data.user) {
    throw new Error(`Supabase did not return auth user for ${seedUser.email}`);
  }

  usersByEmail.set(seedUser.email, data.user);

  return { authUserId: data.user.id, created: true };
}

async function main() {
  const seedUsers = readAccountCsv().map(toSeedUser);
  assertUnique(seedUsers);

  const db = getDb();
  const usersByEmail = await listAuthUsersByEmail();
  let authCreated = 0;
  let profileUpserts = 0;

  for (const seedUser of seedUsers) {
    const { authUserId, created } = await ensureAuthUser(
      seedUser,
      usersByEmail,
    );

    if (created) {
      authCreated += 1;
    }

    await db.user.upsert({
      where: { employeeId: seedUser.employeeId },
      update: {
        authUserId,
        email: seedUser.email,
        role: seedUser.role,
        department: seedUser.department,
        fullName: seedUser.fullName,
        position: seedUser.position,
        affiliation: seedUser.affiliation,
        avatarUrl: seedUser.avatarUrl,
        active: seedUser.active,
      },
      create: {
        authUserId,
        employeeId: seedUser.employeeId,
        email: seedUser.email,
        role: seedUser.role,
        department: seedUser.department,
        fullName: seedUser.fullName,
        position: seedUser.position,
        affiliation: seedUser.affiliation,
        avatarUrl: seedUser.avatarUrl,
        active: seedUser.active,
      },
    });

    profileUpserts += 1;
  }

  const roleCounts = await db.user.groupBy({
    by: ["role"],
    _count: { role: true },
  });

  console.log(
    JSON.stringify(
      {
        source: accountCsvPath,
        usersRead: seedUsers.length,
        authCreated,
        profileUpserts,
        roleCounts,
      },
      (_key, value: unknown) =>
        value instanceof Prisma.Decimal ? value.toString() : value,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getDb().$disconnect();
  });
