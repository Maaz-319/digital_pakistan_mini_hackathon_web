import { useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { Quantity } from "@/components/shared/Quantity";
import { RecordLink } from "@/components/shared/RecordLink";
import { SampleTag } from "@/components/shared/SampleTag";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { Network } from "../nodes";
import { kindIcons } from "./kinds";

/** The same nodes and routes as the 3D view, for reading. */
export function NetworkList({ nodes, routes }: Pick<Network, "nodes" | "routes">) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      {routes.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{t("network.kinds.route")}</h2>
          <DataTable
            label={t("network.kinds.route")}
            rows={routes}
            rowKey={({ id }) => id}
            columns={[
              {
                header: t("shipments.route"),
                cell: ({ from, to, href, isSample }) => {
                  const name = t("shipments.fromTo", { from: from.town, to: to.town });
                  return (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {href ? <RecordLink href={href}>{name}</RecordLink> : name}
                      {isSample && <SampleTag />}
                    </span>
                  );
                },
              },
              { header: t("trade.crop"), cell: ({ crop }) => crop },
              {
                header: t("matches.quantity"),
                isNumber: true,
                cell: ({ quantityKg }) => (
                  <Quantity quantityKg={quantityKg} unit="maund" />
                ),
              },
              {
                header: t("account.status"),
                cell: ({ status }) => <StatusBadge status={status} />,
              },
            ]}
          />
        </section>
      )}
      {nodes.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">{t("network.places")}</h2>
          <DataTable
            label={t("network.places")}
            rows={nodes}
            rowKey={({ id }) => id}
            columns={[
              {
                header: t("network.kind"),
                cell: ({ kind }) => {
                  const Icon = kindIcons[kind];
                  return (
                    <span className="inline-flex items-center gap-2">
                      <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
                      {t(`network.one.${kind}`)}
                    </span>
                  );
                },
              },
              {
                header: t("network.name"),
                cell: ({ title, href, isSample, owner }) => (
                  <>
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {href ? (
                        <RecordLink href={href}>
                          <bdi>{title}</bdi>
                        </RecordLink>
                      ) : (
                        <bdi className="font-medium">{title}</bdi>
                      )}
                      {isSample && <SampleTag />}
                    </span>
                    {owner && (
                      <bdi className="block text-sm text-muted-foreground">{owner}</bdi>
                    )}
                  </>
                ),
              },
              { header: t("network.town"), cell: ({ town }) => town },
              {
                header: t("matches.quantity"),
                cell: (node) => (
                  <>
                    <Quantity quantityKg={node.amountKg} unit="maund" />
                    <span className="block text-sm text-muted-foreground">
                      {t(`network.amount.${node.kind}`)}
                    </span>
                  </>
                ),
              },
            ]}
          />
        </section>
      )}
    </div>
  );
}
