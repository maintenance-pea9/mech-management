import type { JobStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { getStatusLabel } from "@/lib/enums";
import { cn } from "@/lib/utils";

const statusClasses = {
  IN_PROGRESS: "bg-status-progress/10 text-status-progress",
  PENDING_APPROVAL_CLOSE:
    "bg-status-pending-close/10 text-status-pending-close",
  PENDING_APPROVAL_CANCEL:
    "bg-status-pending-cancel/10 text-status-pending-cancel",
  CLOSED: "bg-status-closed/10 text-status-closed",
  CANCELLED: "bg-status-cancelled/10 text-status-cancelled",
} satisfies Record<JobStatus, string>;

export function StatusBadge({
  className,
  status,
}: {
  className?: string;
  status: JobStatus;
}) {
  return (
    <Badge className={cn(statusClasses[status], className)} variant="secondary">
      {getStatusLabel(status)}
    </Badge>
  );
}
