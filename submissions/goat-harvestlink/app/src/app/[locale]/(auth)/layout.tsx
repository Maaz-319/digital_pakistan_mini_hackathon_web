import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { FieldLines } from "@/components/shell/FieldLines";
import { PublicHeader } from "@/components/shell/PublicHeader";
import { SkipLink } from "@/components/shell/SkipLink";

const points = ["compare", "decide", "costs"] as const;

export default function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  const t = useTranslations("landing");
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <PublicHeader />
      <div className="grid flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <aside className="relative isolate hidden flex-col justify-center gap-6 overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex xl:p-16">
          <FieldLines />
          <p className="max-w-md text-2xl font-semibold text-balance">{t("title")}</p>
          <ul className="flex max-w-md flex-col gap-4">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span className="flex h-(--text-base--line-height) items-center">
                  <Check
                    aria-hidden
                    className="size-5 shrink-0 text-sidebar-accent"
                    strokeWidth={2.25}
                  />
                </span>
                {t(`points.${point}`)}
              </li>
            ))}
          </ul>
        </aside>
        <main
          id="content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[600px] flex-col gap-6 px-4 py-8 outline-none md:py-12 lg:justify-center"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
