"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import type { ActionResult, ErrorCode } from "@/lib/errors";

/** The page is out of date after these. It is read again, so a new decision is needed. */
const staleCodes: ErrorCode[] = ["MATCH_CHANGED", "MATCH_NOT_OPEN"];

/** Explains and reloads when the offer changed while someone was deciding. */
export function useFreshTerms(): <Result extends ActionResult<unknown>>(
  result: Result,
) => Result {
  const t = useTranslations("errors");
  const router = useRouter();
  return (result) => {
    if (!result.ok && staleCodes.includes(result.code)) {
      // A message in the form could disappear together with it.
      toast.error(t(result.code, { reference: "" }));
      router.refresh();
    }
    return result;
  };
}
