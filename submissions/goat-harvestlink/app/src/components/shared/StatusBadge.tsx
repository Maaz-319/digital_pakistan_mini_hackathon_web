import {
  CircleCheck,
  CircleDot,
  CircleMinus,
  CircleX,
  Clock,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { statusTones, type StatusKey, type StatusTone } from "./status";

const toneStyles: Record<StatusTone, { icon: LucideIcon; className: string }> = {
  waiting: { icon: Clock, className: "bg-waiting-tint text-waiting" },
  active: { icon: CircleDot, className: "bg-active-tint text-active" },
  good: { icon: CircleCheck, className: "bg-good-tint text-good" },
  problem: { icon: CircleX, className: "bg-problem-tint text-problem" },
  quiet: { icon: CircleMinus, className: "bg-quiet-tint text-quiet" },
};

export function StatusBadge({ status }: { status: StatusKey }) {
  const t = useTranslations("status");
  const { icon: Icon, className } = toneStyles[statusTones[status]];

  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap",
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
      {t(status)}
    </span>
  );
}
