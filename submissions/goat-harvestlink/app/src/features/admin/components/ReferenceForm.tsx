"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { FormError } from "@/components/shared/form/FormMessages";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import type { ActionResult, Failure } from "@/lib/errors";

type FieldErrors = NonNullable<Failure["fieldErrors"]>;

type ReferenceFormProps = {
  schema: z.ZodType;
  action: (input: unknown) => Promise<ActionResult>;
  /** The list to return to. Without it the form stays open. */
  backTo?: { pathname: string; query: Record<string, string> };
  children: (errors: FieldErrors) => ReactNode;
};

/** Saves, tells the administrator and returns to the list. */
export function ReferenceForm({ schema, action, backTo, children }: ReferenceFormProps) {
  const t = useTranslations("common");
  const router = useRouter();
  const { failure, isPending, formProps } = useActionForm({
    schema,
    action,
    warnsBeforeLeaving: true,
    onSuccess() {
      toast.success(t("saved"));
      if (backTo) router.push(backTo);
    },
  });

  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      {children(failure?.fieldErrors ?? {})}
      <FormError failure={failure} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={isPending}>
          {t("save")}
        </Button>
        {backTo && (
          <Button asChild variant="outline">
            <Link href={backTo}>{t("cancel")}</Link>
          </Button>
        )}
      </div>
    </form>
  );
}

type Names = { name_en: string; name_ur: string; name_roman: string };

export function NameFields({ names, errors }: { names?: Names; errors: FieldErrors }) {
  const t = useTranslations("admin.reference");
  return (
    <>
      <TextField
        name="nameEn"
        label={t("nameEn")}
        lang="en"
        dir="ltr"
        defaultValue={names?.name_en}
        error={errors.nameEn}
      />
      <TextField
        name="nameUr"
        label={t("nameUr")}
        lang="ur"
        dir="rtl"
        defaultValue={names?.name_ur}
        error={errors.nameUr}
      />
      <TextField
        name="nameRoman"
        label={t("nameRoman")}
        lang="ur-Latn"
        dir="ltr"
        defaultValue={names?.name_roman}
        error={errors.nameRoman}
      />
    </>
  );
}
