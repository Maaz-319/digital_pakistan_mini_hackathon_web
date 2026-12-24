import { FlaskConical } from "lucide-react";
import { useTranslations } from "next-intl";

/** For everyone who works in a sample organization, docs/SAMPLE_DATA_AND_DEMO.md section 1. */
export function SampleBanner() {
  const t = useTranslations("common");
  return (
    <p className="flex items-start gap-2 rounded-md bg-waiting-tint px-4 py-2 text-sm text-waiting">
      <span className="flex h-(--text-sm--line-height) items-center">
        <FlaskConical aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
      </span>
      {t("sampleBanner")}
    </p>
  );
}
