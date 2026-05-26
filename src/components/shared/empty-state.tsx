import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  description,
  icon: Icon,
  title,
}: {
  description: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <Card className="border border-dashed border-slate-300 bg-white shadow-sm">
      <CardContent className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-pea-500/10 text-pea-500">
          <Icon className="size-6" strokeWidth={1.75} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
            {description}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
