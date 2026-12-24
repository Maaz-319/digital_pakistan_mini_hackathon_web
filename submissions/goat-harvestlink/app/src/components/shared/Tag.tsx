import type { ReactNode } from "react";

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-md border bg-muted px-2 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}
