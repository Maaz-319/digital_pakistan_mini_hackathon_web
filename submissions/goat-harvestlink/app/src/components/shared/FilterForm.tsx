"use client";

import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type FilterFormProps = {
  pathname: string;
  isFiltered: boolean;
  children: ReactNode;
};

/** On phones the filters open with a button, so that the list comes first. Writes the chosen filters to the address, so a list can be shared and reopened. */
export function FilterForm({ pathname, isFiltered, children }: FilterFormProps) {
  const t = useTranslations("filters");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const id = useId();
  const [isOpen, setIsOpen] = useState(isFiltered);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query: Record<string, string> = {};
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim()) query[name] = value.trim();
    }
    startTransition(() => router.push({ pathname, query }));
  }

  return (
    <>
      <Button
        variant="outline"
        className="self-start md:hidden"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen(!isOpen)}
      >
        <SlidersHorizontal aria-hidden />
        {t("title")}
      </Button>
      <form
        id={id}
        role="search"
        onSubmit={handleSubmit}
        className={cn(
          "panel flex flex-col gap-4 p-4 sm:grid sm:grid-cols-2 sm:items-end lg:flex lg:flex-row lg:flex-wrap lg:[&>*:not(:last-child)]:min-w-44 lg:[&>*:not(:last-child)]:flex-1",
          !isOpen && "max-md:hidden",
        )}
      >
        {children}
        <div className="flex flex-wrap gap-2 sm:col-span-full lg:col-auto">
          <Button type="submit" variant="secondary" pending={isPending}>
            {t("apply")}
          </Button>
          {isFiltered && (
            <Button asChild variant="ghost">
              <Link href={pathname}>{t("clear")}</Link>
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
