import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getReferenceData, localizeName } from "@/features/reference/queries";
import { OrganizationForm } from "@/features/settings/components/OrganizationForm";
import { ProfileForm } from "@/features/settings/components/ProfileForm";
import { getSettings } from "@/features/settings/queries";
import { Link } from "@/i18n/navigation";
import { requirePageSession } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("settings") };
}

const card = "flex flex-col gap-5 panel p-4 md:p-6";

async function SettingsForms() {
  const session = await requirePageSession();
  const [t, locale, { phone, organization }, { towns }] = await Promise.all([
    getTranslations(),
    getLocale(),
    getSettings(session),
    getReferenceData(),
  ]);
  const current = organization.location;
  // A town that was switched off stays selected until the user chooses another one.
  const choices =
    current && !towns.some(({ code }) => code === current.code)
      ? [current, ...towns]
      : towns;

  // The key gives another account its own forms, because Next.js keeps earlier pages.
  return (
    <div
      key={session.userId}
      className="grid max-w-[1000px] items-start gap-6 lg:grid-cols-2"
    >
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("settings.profile")}</h2>
        <ProfileForm
          profile={{ fullName: session.fullName, phone, locale: session.locale }}
        />
      </section>
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("settings.business")}</h2>
        <OrganizationForm
          organization={{
            name: organization.name,
            townCode: current?.code ?? null,
            phone: organization.contact_phone,
          }}
          towns={choices.map((town) => ({
            code: town.code,
            name: localizeName(town, locale),
          }))}
        />
      </section>
      <section className={card}>
        <h2 className="text-lg font-semibold">{t("auth.fields.password")}</h2>
        <Button asChild variant="outline" className="self-start">
          <Link href="/update-password">{t("settings.changePassword")}</Link>
        </Button>
      </section>
    </div>
  );
}

export default async function SettingsPage() {
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("nav.settings")} description={t("settings.intro")} />
      <Suspense fallback={<Skeleton className="h-80 max-w-[640px]" />}>
        <SettingsForms />
      </Suspense>
    </>
  );
}
