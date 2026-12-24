import {
  ArrowRight,
  Calculator,
  ClipboardList,
  Lock,
  ShieldCheck,
  Truck,
  UserCheck,
  Warehouse,
  Wheat,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { FieldLines } from "@/components/shell/FieldLines";
import { Button } from "@/components/ui/button";
import { ReturnExample } from "@/features/landing/ReturnExample";
import { Link } from "@/i18n/navigation";

const steps = [
  { key: "register", icon: Wheat },
  { key: "compare", icon: Calculator },
  { key: "decide", icon: UserCheck },
  { key: "deliver", icon: Truck },
] as const;
const principles = [
  { key: "farmer", icon: ShieldCheck },
  { key: "costs", icon: Calculator },
  { key: "privacy", icon: Lock },
] as const;
const audiences = [
  { key: "agents", icon: Wheat },
  { key: "buyers", icon: ClipboardList },
  { key: "storage", icon: Warehouse },
  { key: "transport", icon: Truck },
] as const;

const width = "mx-auto w-full max-w-[1240px] px-4 md:px-6";

export default function LandingPage() {
  const t = useTranslations("landing");

  return (
    <>
      <section className="relative isolate overflow-hidden bg-sidebar text-sidebar-foreground">
        <FieldLines />
        <div
          className={`${width} grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:py-20`}
        >
          <div className="flex flex-col items-start gap-5">
            <p className="text-sm font-medium text-sidebar-accent">{t("eyebrow")}</p>
            <h1 className="text-2xl font-semibold md:text-hero">{t("title")}</h1>
            <p className="max-w-prose text-sidebar-foreground/90">{t("intro")}</p>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                className="bg-sidebar-accent px-5 text-sidebar hover:bg-sidebar-foreground"
              >
                <Link href="/sign-up">
                  {t("createAccount")}
                  <ArrowRight aria-hidden className="rtl:rotate-180" />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="border-sidebar-foreground/40 px-5 text-sidebar-foreground hover:bg-sidebar-foreground/10"
              >
                <Link href="/sign-in">{t("signIn")}</Link>
              </Button>
            </div>
            <a
              href="#how-it-works"
              className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
            >
              {t("seeHow")}
            </a>
          </div>
          <ReturnExample />
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="border-b bg-card">
        <div className={`${width} flex flex-col gap-8 py-12 md:py-16`}>
          <h2 id="how-it-works" className="scroll-mt-6 text-2xl font-semibold">
            {t("how.title")}
          </h2>
          <ol className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ key, icon: Icon }, index) => (
              <li
                key={key}
                className="flex flex-col gap-3 border-t-2 border-primary pt-4"
              >
                <span className="flex items-center justify-between text-primary">
                  <Icon aria-hidden className="size-7" strokeWidth={1.5} />
                  <span aria-hidden className="figures text-sm font-semibold">
                    {index + 1}
                  </span>
                </span>
                <h3 className="text-lg font-semibold">{t(`how.${key}Title`)}</h3>
                <p className="text-sm text-muted-foreground">{t(`how.${key}Text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="principles-title"
        className={`${width} grid gap-8 py-12 md:py-16 lg:grid-cols-[1fr_2fr] lg:gap-14`}
      >
        <h2 id="principles-title" className="text-2xl font-semibold">
          {t("principles.title")}
        </h2>
        <ul className="flex flex-col divide-y">
          {principles.map(({ key, icon: Icon }) => (
            <li key={key} className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-good-tint text-good">
                <Icon aria-hidden className="size-5" strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="font-semibold">{t(`principles.${key}Title`)}</h3>
                <p className="text-muted-foreground">{t(`principles.${key}Text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="who-title" className="border-t bg-secondary">
        <div className={`${width} flex flex-col gap-6 py-12 md:py-16`}>
          <h2 id="who-title" className="text-2xl font-semibold">
            {t("who.title")}
          </h2>
          <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
            {audiences.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-start gap-3">
                <span className="flex h-(--text-base--line-height) items-center">
                  <Icon
                    aria-hidden
                    className="size-5 shrink-0 text-primary"
                    strokeWidth={1.75}
                  />
                </span>
                {t(`who.${key}`)}
              </li>
            ))}
          </ul>
          <Button asChild className="self-start px-5">
            <Link href="/sign-up">{t("createAccount")}</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
