"use client";

import { Command } from "cmdk";
import { Check, ChevronsUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ValidationKey } from "@/lib/errors";
import { FieldNote } from "./FormMessages";

export type PickerOption = {
  value: string;
  label: string;
  /** Other words that find it, such as the names in the other languages. */
  keywords?: string[];
};

type PickerFieldProps = {
  name: string;
  label: string;
  placeholder: string;
  hint?: string;
  error?: ValidationKey;
  options: PickerOption[];
  value: string;
  onValueChange: (value: string) => void;
};

function matches(_value: string, search: string, keywords: string[] = []): number {
  return keywords.join(" ").toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0;
}

/** A searchable list for farmers and towns. */
export function PickerField(props: PickerFieldProps) {
  const { name, label, placeholder, hint, error, options, value, onValueChange } = props;
  const t = useTranslations("filters");
  const [isOpen, setIsOpen] = useState(false);
  const id = `${useId()}${name}`;
  const noteId = `${id}-note`;
  const selected = options.find((option) => option.value === value);

  return (
    <div className="flex flex-col gap-1.5">
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          {/* The name lets the form move the focus here. Its value comes from the input below. */}
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={`${id}-list`}
            name={name}
            aria-labelledby={`${id}-label ${id}-value`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? noteId : undefined}
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-1 text-start text-base aria-invalid:border-destructive md:min-h-10"
          >
            <span
              id={`${id}-value`}
              className={selected ? "min-w-0 break-words" : "text-muted-foreground"}
            >
              <bdi>{selected?.label ?? placeholder}</bdi>
            </span>
            <ChevronsUpDown aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
          </button>
        </PopoverTrigger>
        <PopoverContent
          id={`${id}-list`}
          align="start"
          className="p-0"
          aria-label={label}
        >
          <Command filter={matches} label={label}>
            <Command.Input
              placeholder={t("search")}
              className="min-h-11 w-full border-b bg-transparent px-4 py-1 text-base placeholder:text-muted-foreground"
            />
            <Command.List className="max-h-64 overflow-y-auto p-1">
              <Command.Empty className="px-3 py-2 text-sm text-muted-foreground">
                {t("noResults")}
              </Command.Empty>
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value || "all"}
                  keywords={[option.label, ...(option.keywords ?? [])]}
                  onSelect={() => {
                    onValueChange(option.value);
                    setIsOpen(false);
                  }}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-1 data-[selected=true]:bg-muted"
                >
                  <bdi className="min-w-0 break-words">{option.label}</bdi>
                  {option.value === value && (
                    <Check aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                  )}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </PopoverContent>
      </Popover>
      <input type="hidden" name={name} value={value} />
      <FieldNote id={noteId} hint={hint} error={error} />
    </div>
  );
}
