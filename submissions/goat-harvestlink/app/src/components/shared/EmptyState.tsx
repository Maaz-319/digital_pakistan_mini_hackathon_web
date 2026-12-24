import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  /** The page title when the state is the whole page. */
  headingLevel?: "h1" | "h2" | "h3";
};

/** Also used for errors and missing pages: what happened, then what to do next. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  headingLevel: Heading = "h2",
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 panel p-4 md:p-6">
      <span className="flex size-11 items-center justify-center rounded-md bg-good-tint text-good">
        <Icon aria-hidden className="size-6" strokeWidth={1.75} />
      </span>
      <Heading className="text-lg font-semibold">{title}</Heading>
      <p className="max-w-prose text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}
