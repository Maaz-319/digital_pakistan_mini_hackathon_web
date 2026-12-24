import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ConvertedQuantity } from "@/components/shared/ConvertedQuantity";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { NetworkNode, NetworkRoute } from "../nodes";

type NetworkPanelProps = { node?: NetworkNode; route?: NetworkRoute };

type Fact = { label: string; value: ReactNode };

/** Facts of what was selected in the 3D view, and the way to its record. */
export function NetworkPanel({ node, route }: NetworkPanelProps) {
  const t = useTranslations();
  const selected = node ?? route;
  if (!selected) {
    return (
      <section aria-live="polite" className="panel p-4 text-muted-foreground md:p-6">
        {t("network.choose")}
      </section>
    );
  }
  const facts: Fact[] = node
    ? [
        { label: t("network.town"), value: node.town },
        ...(node.vehicleType
          ? [
              {
                label: t("vehicles.type"),
                value: t(`vehicles.types.${node.vehicleType}`),
              },
            ]
          : []),
        {
          label: t(`network.amount.${node.kind}`),
          value: <ConvertedQuantity quantityKg={node.amountKg} unit="maund" />,
        },
        ...(node.totalKg === null
          ? []
          : [
              {
                label: t("storage.capacity.total"),
                value: <Quantity quantityKg={node.totalKg} unit="tonne" />,
              },
            ]),
      ]
    : route
      ? [
          { label: t("trade.crop"), value: route.crop },
          {
            label: t("matches.quantity"),
            value: <ConvertedQuantity quantityKg={route.quantityKg} unit="maund" />,
          },
          { label: t("account.status"), value: <StatusBadge status={route.status} /> },
        ]
      : [];
  return (
    <section aria-live="polite" className="flex flex-col gap-4 panel p-4 md:p-6">
      <div>
        <p className="text-sm text-muted-foreground">
          {t(`network.one.${node ? node.kind : "route"}`)}
        </p>
        <h2 className="text-lg font-semibold break-words">
          {node ? (
            <bdi>{node.title}</bdi>
          ) : (
            route && t("shipments.fromTo", { from: route.from.town, to: route.to.town })
          )}
        </h2>
        {node?.owner && <bdi className="block text-sm">{node.owner}</bdi>}
        {selected.isSample && <SampleTag />}
      </div>
      <dl className="flex flex-col gap-3">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {selected.href && (
        <Button asChild className="self-start">
          <Link href={selected.href}>{t("network.open")}</Link>
        </Button>
      )}
    </section>
  );
}
