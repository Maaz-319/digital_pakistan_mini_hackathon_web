"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { TextareaField } from "@/components/shared/form/TextareaField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { failDelivery } from "../actions";
import { failureFormSchema } from "../schema";

/** The last step of a sale of which nothing arrived. */
export function DeliveryFailed({ matchId }: { matchId: string }) {
  const t = useTranslations("matches.failure");
  const { failure, isPending, formProps } = useActionForm({
    schema: failureFormSchema,
    action: (values) => failDelivery({ ...values, matchId }),
    onSuccess: () => toast.success(t("done")),
    warnsBeforeLeaving: true,
  });
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("text")}</p>
      </div>
      <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
        <TextareaField
          name="reason"
          label={t("reason")}
          hint={t("reasonHint")}
          error={failure?.fieldErrors?.reason}
        />
        <FormError failure={failure} />
        <Button type="submit" pending={isPending} className="self-start">
          {t("submit")}
        </Button>
      </form>
    </section>
  );
}
