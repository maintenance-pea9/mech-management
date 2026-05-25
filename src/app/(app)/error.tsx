"use client";

import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="size-6" strokeWidth={1.75} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            ไม่สามารถแสดงข้อมูลได้
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            กรุณาลองใหม่อีกครั้ง
          </p>
        </div>
        <Button onClick={() => reset()}>ลองใหม่</Button>
      </div>
    </div>
  );
}
