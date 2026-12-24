"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { QuantityField } from "@/components/shared/form/QuantityField";
import { TextField } from "@/components/shared/form/TextField";
import { useActionForm } from "@/components/shared/form/useActionForm";
import { Button } from "@/components/ui/button";
import { Calculation, NetFigure } from "@/features/matching/components/Calculation";
import type { Estimate } from "@/features/matching/engine/types";
import type { ActionResult } from "@/lib/errors";
import { fromPricePerKg } from "@/lib/money";
import { toFieldValue, type QuantityUnit } from "@/lib/units";
import { counterOffer, previewCounterOffer } from "../actions";
import { agentCounterFormSchema, termsFormSchema } from "../schema";
import { ConsentFields } from "./FarmerDecisionForm";
import { useFreshTerms } from "./useFreshTerms";

type CounterFormProps = {
  matchId: string;
  role: "agent" | "buyer";
  quantityKg: number;
  pricePerKg: number;
  unit: QuantityUnit;
};

/**
 * New terms. An agent first sees what the farmer would keep and asks the farmer, because
 * sending the offer means that the farmer agreed to it.
 */
export function CounterForm(props: CounterFormProps) {
  const { matchId, role, quantityKg, pricePerKg } = props;
  const t = useTranslations();
  const refreshIfStale = useFreshTerms();
  const [quantity, setQuantity] = useState(toFieldValue(quantityKg, props.unit));
  const [unit, setUnit] = useState(props.unit);
  const [price, setPrice] = useState(String(fromPricePerKg(pricePerKg, props.unit)));
  const [preview, setPreview] = useState<{ estimate: Estimate | null } | null>(null);
  const mustPreview = role === "agent" && !preview;

  const { failure, isPending, formProps } = useActionForm<"preview" | "sent">({
    schema: preview ? agentCounterFormSchema : termsFormSchema,
    action: async (values): Promise<ActionResult<"preview" | "sent">> => {
      if (mustPreview) {
        const result = await previewCounterOffer({ ...values, matchId });
        if (!result.ok) return result;
        setPreview({ estimate: result.data });
        return { ok: true, data: "preview" };
      }
      const net = preview?.estimate?.net ?? null;
      const result = refreshIfStale(await counterOffer({ ...values, matchId, net }));
      if (result.ok) return { ok: true, data: "sent" };
      if (result.code === "MATCH_CHANGED") setPreview(null);
      return result;
    },
    onSuccess: (step) => {
      if (step === "sent") toast.success(t("matches.counter.sent"));
    },
  });
  const errors = failure?.fieldErrors ?? {};
  /** Other terms need another estimate and another answer from the farmer. */
  const change = (apply: () => void) => {
    apply();
    setPreview(null);
  };

  return (
    <form {...formProps} className="flex max-w-[640px] flex-col gap-5">
      <p className="text-sm text-muted-foreground">{t(`matches.counter.text.${role}`)}</p>
      <TextField
        name="price"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        label={t(`matches.counter.price.${unit}`)}
        value={price}
        onChange={({ target }) => change(() => setPrice(target.value))}
        error={errors.price}
      />
      <QuantityField
        label={t("matches.quantity")}
        value={quantity}
        onValueChange={(value) => change(() => setQuantity(value))}
        unit={unit}
        onUnitChange={(value) => change(() => setUnit(value))}
        error={errors.quantity}
      />
      {preview && (
        <div aria-live="polite" className="flex flex-col gap-5">
          {preview.estimate ? (
            <>
              <NetFigure estimate={preview.estimate} />
              <Calculation estimate={preview.estimate} />
            </>
          ) : (
            <p>{t("matches.estimate.none")}</p>
          )}
          <p className="font-medium">{t("matches.counter.agreed")}</p>
          <ConsentFields errors={errors} />
        </div>
      )}
      <FormError failure={failure} />
      <Button type="submit" variant="outline" pending={isPending} className="self-start">
        {t(mustPreview ? "matches.counter.preview" : "matches.counter.send")}
      </Button>
    </form>
  );
}
