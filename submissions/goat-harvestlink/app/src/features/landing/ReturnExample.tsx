import { Check, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { Money } from "@/components/shared/Money";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";

// An illustration, labelled as a sample on the page. The figures are the worked
// example in docs/BUSINESS_LOGIC_AND_MATCHING.md section 10.
const lotQuantityKg = 10_000;
const options = [
  {
    buyer: "faisalabad",
    pricePerMaund: 2190,
    transport: 28_995,
    storage: 4500,
    other: 20_914.12,
    net: 482_155.55,
  },
  {
    buyer: "lahore",
    pricePerMaund: 2130,
    transport: 33_317,
    storage: 0,
    other: 20_775.82,
    net: 476_939.93,
  },
  {
    buyer: "multan",
    pricePerMaund: 2200,
    transport: 52_849,
    storage: 0,
    other: 21_186.87,
    net: 473_439.03,
  },
] as const;

export function ReturnExample() {
  const t = useTranslations("landing.example");

  return (
    <section
      aria-labelledby="example-title"
      className="overflow-hidden rounded-lg bg-card text-foreground shadow-overlay"
    >
      <div className="flex flex-col gap-2 border-b p-4 md:px-6 md:py-5">
        <h2 id="example-title" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <span>{t("lot")}</span>
          <Quantity quantityKg={lotQuantityKg} unit="maund" />
          <SampleTag />
        </p>
      </div>
      <ol>
        {options.map((option) => (
          <li
            key={option.buyer}
            className="flex flex-col gap-3 border-b p-4 last:border-0 md:px-6 md:py-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div>
                <h3 className="font-semibold">{t(option.buyer)}</h3>
                {option.buyer === "faisalabad" && (
                  <p className="flex items-center gap-2 text-sm text-good">
                    <Check aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
                    {t("best")}
                  </p>
                )}
                {option.buyer === "multan" && (
                  <p className="flex items-center gap-2 text-sm text-waiting">
                    <TriangleAlert
                      aria-hidden
                      className="size-5 shrink-0"
                      strokeWidth={1.75}
                    />
                    {t("highest")}
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t("net")}</p>
                <p className="text-lg font-semibold md:text-2xl">
                  <EstimateLabel kind="estimate">
                    <Money amount={option.net} />
                  </EstimateLabel>
                </p>
              </div>
            </div>
            <ShareBar option={option} />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-4">
              <Cost label={t("offer")}>
                <Money amount={option.pricePerMaund} per="maund" />
              </Cost>
              <Cost label={t("transport")}>
                <Money amount={option.transport} />
              </Cost>
              <Cost label={t("storage")}>
                <Money amount={option.storage} />
              </Cost>
              <Cost label={t("other")}>
                <Money amount={option.other} />
              </Cost>
            </dl>
          </li>
        ))}
      </ol>
      <p className="border-t bg-muted p-4 text-sm text-muted-foreground md:px-6">
        {t("note")}
      </p>
    </section>
  );
}

const parts = [
  { key: "net", color: "bg-primary" },
  { key: "transport", color: "bg-active" },
  { key: "storage", color: "bg-accent-ochre" },
  { key: "other", color: "bg-input" },
] as const;

/** A picture of the figures below it, which carry the information. */
function ShareBar({ option }: { option: (typeof options)[number] }) {
  return (
    <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-sm">
      {parts.map(
        ({ key, color }) =>
          option[key] > 0 && (
            <span key={key} className={color} style={{ flexGrow: option[key] }} />
          ),
      )}
    </div>
  );
}

function Cost({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
