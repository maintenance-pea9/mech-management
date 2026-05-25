import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type MetricCardProps = {
  className?: string;
  deltaLabel: string;
  icon: LucideIcon;
  label: string;
  toneClassName: string;
  value: number;
};

export function MetricCard({
  className,
  deltaLabel,
  icon: Icon,
  label,
  toneClassName,
  value,
}: MetricCardProps) {
  return (
    <Card
      className={cn(
        "border border-slate-200 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md",
        className,
      )}
    >
      <CardHeader>
        <div>
          <CardDescription>{label}</CardDescription>
          <CardTitle className="mt-2 text-3xl font-semibold tabular-nums">
            {value.toLocaleString("th-TH")}
          </CardTitle>
        </div>
        <CardAction>
          <div
            className={cn(
              "flex size-10 items-center justify-center rounded-2xl",
              toneClassName,
            )}
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-slate-500">{deltaLabel}</p>
      </CardContent>
    </Card>
  );
}
