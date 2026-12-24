import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Detail = { label: string; value: ReactNode };

type DetailListProps = {
  details: Detail[];
  /** Beside other content on wide screens, so one fact per line. */
  isNarrow?: boolean;
};

export function DetailList({ details, isNarrow = false }: DetailListProps) {
  return (
    <dl
      className={cn(
        "panel grid grid-cols-2 gap-x-4 gap-y-4 p-4 md:gap-x-6 md:p-6",
        isNarrow ? "lg:grid-cols-1 lg:gap-y-0 lg:divide-y lg:py-3" : "lg:grid-cols-3",
      )}
    >
      {details.map(({ label, value }) => (
        <div
          key={label}
          className={cn(
            "min-w-0",
            isNarrow && "lg:flex lg:items-baseline lg:justify-between lg:gap-4 lg:py-2.5",
          )}
        >
          <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "min-w-0 font-medium break-words",
              isNarrow && "lg:text-end lg:text-sm",
            )}
          >
            {value ?? "–"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
