import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { Failure, ValidationKey } from "@/lib/errors";

export function FieldError({ id, error }: { id: string; error: ValidationKey }) {
  const t = useTranslations("validation");
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm text-destructive">
      <span className="flex h-(--text-sm--line-height) items-center">
        <CircleAlert aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
      </span>
      {t(error)}
    </p>
  );
}

/** The hint of a field, or its error in the same place. */
export function FieldNote({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: ValidationKey;
}) {
  if (error) return <FieldError id={id} error={error} />;
  if (!hint) return null;
  return (
    <p id={id} className="text-sm text-muted-foreground">
      {hint}
    </p>
  );
}

/** Announced when it appears. Field problems are shown beside their fields instead. */
export function FormError({
  failure,
  action,
}: {
  failure: Failure | null;
  action?: ReactNode;
}) {
  const t = useTranslations("errors");
  return (
    <div role="alert">
      {failure && (
        <div className="flex flex-col items-start gap-1 rounded-md bg-problem-tint p-3 text-sm text-problem">
          <p>{t(failure.code, { reference: failure.params?.reference ?? "" })}</p>
          {action}
        </div>
      )}
    </div>
  );
}
