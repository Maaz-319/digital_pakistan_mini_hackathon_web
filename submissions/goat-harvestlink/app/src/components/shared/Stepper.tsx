import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type StepperProps = {
  /** Describes the steps to a screen reader. */
  label: string;
  steps: string[];
  /** The step that is happening now. All are done when it is the number of steps. */
  current: number;
};

/** Where a sale or a load stands. The words carry the state, not only the colour. */
export function Stepper({ label, steps, current }: StepperProps) {
  return (
    <ol aria-label={label} className="panel flex px-2 py-4 md:px-6">
      {steps.map((step, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <li
            key={step}
            aria-current={isCurrent ? "step" : undefined}
            className="relative flex min-w-0 flex-1 flex-col items-center gap-2 px-1 text-center"
          >
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute end-1/2 top-3.5 h-0.5 w-full",
                  index <= current ? "bg-primary" : "bg-border",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "figures z-10 flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold",
                isDone && "border-primary bg-primary text-primary-foreground",
                isCurrent && "border-primary bg-card text-primary",
                !isDone && !isCurrent && "border-border bg-card text-muted-foreground",
              )}
            >
              {isDone ? <Check className="size-4" strokeWidth={3} /> : index + 1}
            </span>
            <span
              className={cn(
                "text-xs md:text-sm",
                isCurrent ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
