import { ShieldAlert } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type ForbiddenPageProps = {
  searchParams?: {
    from?: string | string[];
  };
};

export default function ForbiddenPage({ searchParams }: ForbiddenPageProps) {
  const fromPath = Array.isArray(searchParams?.from)
    ? searchParams?.from[0]
    : searchParams?.from;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        description="บัญชีของคุณไม่มีสิทธิ์เข้าถึงหน้านี้"
        title="ไม่สามารถเข้าถึงได้"
      />

      <Card className="border border-slate-200 shadow-sm">
        <CardContent className="flex flex-col items-center gap-4 px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="size-6" strokeWidth={1.75} />
          </div>
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-semibold text-slate-950">
              สิทธิ์การใช้งานไม่เพียงพอ
            </h2>
            <p className="text-sm text-slate-600">
              {fromPath
                ? `ระบบได้ป้องกันการเข้าถึง ${fromPath} ตามบทบาทของผู้ใช้`
                : "ระบบได้ป้องกันการเข้าถึงตามบทบาทของผู้ใช้"}
            </p>
          </div>
          <Button asChild>
            <Link href="/dashboard">กลับไปแดชบอร์ด</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
