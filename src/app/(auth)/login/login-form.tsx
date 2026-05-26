"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { loginAction, type LoginFormState } from "./actions";

type DemoAccount = {
  employeeId: string;
  email: string;
  fullName: string;
  role: string;
  department: string;
};

type LoginFormProps = {
  demoAccounts: DemoAccount[];
  demoPassword: string;
  showDemoAccounts: boolean;
};

const initialState: LoginFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      className="h-11 w-full rounded-xl bg-[#1E5AA8] text-base font-semibold text-white hover:bg-[#174987]"
      disabled={pending}
      type="submit"
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
          กำลังเข้าสู่ระบบ
        </>
      ) : (
        "เข้าสู่ระบบ"
      )}
    </Button>
  );
}

export function LoginForm({
  demoAccounts,
  demoPassword,
  showDemoAccounts,
}: LoginFormProps) {
  const [state, formAction] = useFormState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label
          className="text-sm font-medium text-slate-700"
          htmlFor="identifier"
        >
          อีเมลหรือรหัสพนักงาน
        </label>
        <div className="relative">
          <UserRound
            aria-hidden="true"
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            autoComplete="username"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none ring-[#1E5AA8]/20 transition focus:border-[#1E5AA8] focus:ring-4"
            id="identifier"
            name="identifier"
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="name@pea.co.th หรือ 299659"
            type="text"
            value={identifier}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700" htmlFor="password">
          รหัสผ่าน
        </label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            autoComplete="current-password"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 outline-none ring-[#1E5AA8]/20 transition focus:border-[#1E5AA8] focus:ring-4"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <button
            aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            onClick={() => setShowPassword((current) => !current)}
            type="button"
          >
            {showPassword ? (
              <EyeOff className="size-4" strokeWidth={1.75} />
            ) : (
              <Eye className="size-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex items-center gap-2 text-slate-600">
          <input
            className="size-4 rounded border-slate-300 text-[#1E5AA8] focus:ring-[#1E5AA8]"
            name="remember"
            type="checkbox"
          />
          จดจำการเข้าสู่ระบบ
        </label>
        <a className="font-medium text-[#1E5AA8] hover:underline" href="#">
          ลืมรหัสผ่าน
        </a>
      </div>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />

      {showDemoAccounts && demoAccounts.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50">
          <button
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-slate-700"
            onClick={() => setDemoOpen((current) => !current)}
            type="button"
          >
            บัญชีทดลอง
            <ChevronDown
              className={`size-4 transition ${demoOpen ? "rotate-180" : ""}`}
              strokeWidth={1.75}
            />
          </button>
          {demoOpen ? (
            <div className="space-y-2 border-t border-slate-200 p-3">
              {demoAccounts.map((account) => (
                <button
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-[#1E5AA8] hover:bg-blue-50"
                  key={account.employeeId}
                  onClick={() => {
                    setIdentifier(account.employeeId);
                    setPassword(demoPassword);
                  }}
                  type="button"
                >
                  <span className="block text-sm font-medium text-slate-900">
                    {account.fullName}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {account.employeeId} · {account.role} · {account.department}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
