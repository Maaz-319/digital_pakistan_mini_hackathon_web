import { useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import type { ValidationKey } from "@/lib/errors";
import { FieldNote } from "./FormMessages";

type SelectFieldProps = {
  name: string;
  label: string;
  hint?: string;
  error?: ValidationKey;
  defaultValue: string;
  /** For a form that reacts to the choice. */
  onValueChange?: (value: string) => void;
  /** <option> elements. */
  children: ReactNode;
};

export function SelectField(props: SelectFieldProps) {
  const { name, label, hint, error, defaultValue, onValueChange, children } = props;
  const id = `${useId()}${name}`;
  const noteId = `${id}-note`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        // Pages on the server use this field as well, and they cannot pass a function.
        onChange={onValueChange && ((event) => onValueChange(event.target.value))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? noteId : undefined}
        className="select-arrow min-h-11 w-full rounded-md border border-input bg-card px-3 py-1 text-base aria-invalid:border-destructive md:min-h-10"
      >
        {children}
      </select>
      <FieldNote id={noteId} hint={hint} error={error} />
    </div>
  );
}
