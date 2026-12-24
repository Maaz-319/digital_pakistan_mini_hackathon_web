import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Tag } from "./Tag";

type EstimateLabelProps = {
  kind: "estimate" | "confirmed";
  /** The figure, usually a Money component. */
  children: ReactNode;
};

export function EstimateLabel({ kind, children }: EstimateLabelProps) {
  const t = useTranslations("common");

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span
        className={
          kind === "estimate" ? "border-b border-dotted border-foreground" : undefined
        }
      >
        {children}
      </span>
      <Tag>
        {kind === "confirmed" && <Check aria-hidden className="size-4 text-good" />}
        {t(kind === "estimate" ? "estimate" : "confirmed")}
      </Tag>
    </span>
  );
}
