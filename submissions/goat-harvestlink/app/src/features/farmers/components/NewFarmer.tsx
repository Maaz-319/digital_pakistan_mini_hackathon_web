"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import type { PickerOption } from "@/components/shared/form/PickerField";
import { useRouter } from "@/i18n/navigation";
import { NewFarmerForm } from "./NewFarmerForm";

/** The form as a page of its own. Opens the farmer afterwards. */
export function NewFarmer({ towns }: { towns: PickerOption[] }) {
  const t = useTranslations("farmers");
  const router = useRouter();
  // Next.js keeps this page after leaving it, so the next farmer needs an empty form.
  const [version, setVersion] = useState(0);
  return (
    <NewFarmerForm
      key={version}
      towns={towns}
      onAdded={({ farmerId }) => {
        toast.success(t("added"));
        setVersion(version + 1);
        router.push(`/farmers/${farmerId}`);
      }}
    />
  );
}
