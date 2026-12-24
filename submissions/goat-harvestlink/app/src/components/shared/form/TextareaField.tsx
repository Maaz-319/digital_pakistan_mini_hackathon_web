import { useId } from "react";
import { Label } from "@/components/ui/label";
import type { ValidationKey } from "@/lib/errors";
import { FieldNote } from "./FormMessages";

type TextareaFieldProps = {
  name: string;
  label: string;
  hint?: string;
  error?: ValidationKey;
  defaultValue?: string;
};

export function TextareaField(props: TextareaFieldProps) {
  const { name, label, hint, error, defaultValue } = props;
  const id = `${useId()}${name}`;
  const noteId = `${id}-note`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        name={name}
        rows={3}
        dir="auto"
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? noteId : undefined}
        className="w-full rounded-md border border-input bg-card px-3 py-2 text-base aria-invalid:border-destructive"
      />
      <FieldNote id={noteId} hint={hint} error={error} />
    </div>
  );
}
