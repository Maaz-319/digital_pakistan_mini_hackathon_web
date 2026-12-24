import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/PageHeader";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { getReferenceData, localizeName } from "@/features/reference/queries";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.signUp");
  return { title: t("title") };
}

export default async function SignUpPage() {
  const [t, locale, { towns }] = await Promise.all([
    getTranslations("auth"),
    getLocale(),
    getReferenceData(),
  ]);
  return (
    <>
      <PageHeader title={t("signUp.title")} description={t("signUp.intro")} />
      <SignUpForm
        towns={towns.map((town) => ({
          code: town.code,
          name: localizeName(town, locale),
        }))}
      />
      <p className="flex flex-wrap items-center gap-x-2 text-sm">
        {t("signUp.haveAccount")}
        <Link
          href="/sign-in"
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          {t("signIn.title")}
        </Link>
      </p>
    </>
  );
}
