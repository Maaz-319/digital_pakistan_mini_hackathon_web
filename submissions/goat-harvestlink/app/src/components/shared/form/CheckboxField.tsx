import { useId } from "react";

type CheckboxFieldProps = {
  name: string;
  label: string;
  hint?: string;
  defaultChecked: boolean;
};

export function CheckboxField({ name, label, hint, defaultChecked }: CheckboxFieldProps) {
  const id = `${useId()}${name}`;
  return (
    <div>
      <label
        htmlFor={id}
        className="flex min-h-11 items-center gap-3 text-sm font-medium"
      >
        <input
          id={id}
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          aria-describedby={hint ? `${id}-note` : undefined}
          className="size-5 shrink-0 accent-primary"
        />
        {label}
      </label>
      {hint && (
        <p id={`${id}-note`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
