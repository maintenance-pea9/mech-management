import { getAgingBucket } from "@/lib/format-thai";
import { cn } from "@/lib/utils";

export function AgingCell({
  className,
  months,
}: {
  className?: string;
  months: number;
}) {
  const bucket = getAgingBucket(months);

  return (
    <span
      className={cn(
        "inline-flex h-7 min-w-24 items-center justify-center rounded-lg px-2 text-xs font-semibold tabular-nums",
        bucket.className,
        className,
      )}
    >
      {months} เดือน
    </span>
  );
}
