import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { Link } from "@/i18n/navigation";
import { toLocalPath } from "@/lib/auth/paths";
import { getPublicEnv } from "@/lib/env";

type SearchParams = PageProps<"/[locale]/sign-in">["searchParams"];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.signIn");
  return { title: t("title") };
}

async function SignInWithNext({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams;
  const requested = typeof next === "string" ? next : null;
  return (
    <SignInForm next={toLocalPath(requested, getPublicEnv().siteUrl) ?? "/dashboard"} />
  );
}

export default function SignInPage({ searchParams }: PageProps<"/[locale]/sign-in">) {
  const t = useTranslations("auth");
  const linkStyle =
    "inline-flex min-h-11 items-center font-medium underline underline-offset-4";
  return (
    <>
      <PageHeader title={t("signIn.title")} />
      <Suspense fallback={<Skeleton className="h-56" />}>
        <SignInWithNext searchParams={searchParams} />
      </Suspense>
      <div className="flex flex-col items-start text-sm">
        <Link href="/forgot-password" className={linkStyle}>
          {t("signIn.forgot")}
        </Link>
        <p className="flex flex-wrap items-center gap-x-2">
          {t("signIn.noAccount")}
          <Link href="/sign-up" className={linkStyle}>
            {t("signUp.title")}
          </Link>
        </p>
      </div>
    </>
  );
}
