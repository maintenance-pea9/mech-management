"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/lib/db";
import { normalizeLoginIdentifier } from "@/lib/login-identifiers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginFormState = {
  error?: string;
  identifier?: string;
};

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "กรุณากรอกอีเมลหรือรหัสพนักงาน"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

async function resolveEmail(identifier: string) {
  const normalized = normalizeLoginIdentifier(identifier);

  if (normalized.type === "email") {
    return normalized.value;
  }

  const user = await getDb().user.findUnique({
    where: { employeeId: normalized.value },
    select: { email: true, active: true },
  });

  if (!user?.active) {
    return null;
  }

  return user.email;
}

export async function loginAction(
  _previousState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "กรุณาตรวจสอบข้อมูลอีกครั้ง",
    };
  }

  let email: string | null = null;

  try {
    email = await resolveEmail(parsed.data.identifier);
  } catch {
    return { error: "กรุณากรอกอีเมลหรือรหัสพนักงานให้ถูกต้อง" };
  }

  if (!email) {
    return { error: "ไม่พบบัญชีผู้ใช้งานนี้ หรือบัญชีถูกปิดใช้งาน" };
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "อีเมล/รหัสพนักงาน หรือรหัสผ่านไม่ถูกต้อง" };
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
