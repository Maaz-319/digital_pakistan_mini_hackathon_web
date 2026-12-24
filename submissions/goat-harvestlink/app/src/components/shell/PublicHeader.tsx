import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandMark } from "./Brand";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function PublicHeader() {
  const t = useTranslations("common");
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex min-h-16 max-w-[1240px] items-center justify-between gap-2 px-4 md:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 text-lg font-semibold"
        >
          <BrandMark />
          <bdi lang="en" className="max-sm:sr-only">
            {t("appName")}
          </bdi>
        </Link>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
