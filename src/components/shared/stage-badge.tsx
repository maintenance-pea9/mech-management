import type { PendingStage } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { getStageLabel } from "@/lib/enums";
import { cn } from "@/lib/utils";

const stageClasses = {
  REVIEW: "bg-stage-review/10 text-stage-review",
  SOURCING: "bg-stage-sourcing/10 text-stage-sourcing",
  WAITING: "bg-stage-waiting/10 text-stage-waiting",
  IN_PROGRESS: "bg-stage-progress/10 text-stage-progress",
  CLOSING: "bg-stage-closing/10 text-stage-closing",
} satisfies Record<PendingStage, string>;

export function StageBadge({
  className,
  stage,
}: {
  className?: string;
  stage: PendingStage;
}) {
  return (
    <Badge className={cn(stageClasses[stage], className)} variant="secondary">
      {getStageLabel(stage)}
    </Badge>
  );
}
