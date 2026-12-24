import { useId, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ValidationKey } from "@/lib/errors";
import { FieldNote } from "./FormMessages";

type TextFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  name: string;
  label: string;
  hint?: string;
  error?: ValidationKey;
};

/** Label above, hint below, and an error in place of the hint. */
export function TextField({ name, label, hint, error, ...props }: TextFieldProps) {
  // Unique, because Next.js keeps earlier pages with the same fields in the document.
  const id = `${useId()}${name}`;
  const noteId = `${id}-note`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? noteId : undefined}
        {...props}
      />
      <FieldNote id={noteId} hint={hint} error={error} />
    </div>
  );
}
