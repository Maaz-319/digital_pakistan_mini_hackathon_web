import { useTranslations } from "next-intl";
import { Tag } from "./Tag";

/** Required on every record with is_sample = true. */
export function SampleTag() {
  const t = useTranslations("common");
  return <Tag>{t("sample")}</Tag>;
}
