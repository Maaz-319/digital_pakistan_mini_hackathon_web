import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/** The one thing that happens next with a record. */
export function NextNotice({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-lg border border-active/20 bg-active-tint px-4 py-3 text-sm font-medium text-active">
      <span className="flex h-(--text-sm--line-height) items-center">
        <ArrowRight
          aria-hidden
          className="size-4 shrink-0 rtl:rotate-180"
          strokeWidth={2}
        />
      </span>
      {children}
    </p>
  );
}
