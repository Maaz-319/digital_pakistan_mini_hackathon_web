import { useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { auditActions, auditEntities } from "../audit";
import type { AuditEntry } from "../queries";

export function AuditLogTable({ rows }: { rows: AuditEntry[] }) {
  const t = useTranslations("admin.audit");

  return (
    <DataTable
      label={t("title")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("time"),
          cell: ({ created_at }) => <DateText value={created_at} showTime />,
        },
        {
          header: t("actor"),
          cell: ({ actorName }) =>
            actorName ? <bdi>{actorName}</bdi> : t("removedAccount"),
        },
        {
          header: t("action"),
          cell: ({ action }) => {
            const known = auditActions.find((candidate) => candidate === action);
            return known ? t(`actions.${known}`) : <code lang="en">{action}</code>;
          },
        },
        {
          header: t("record"),
          cell: ({ entity, entity_id, recordName }) => {
            const known = auditEntities.find((candidate) => candidate === entity);
            return (
              <>
                {known ? t(`entities.${known}`) : <code lang="en">{entity}</code>}{" "}
                {recordName ? (
                  <bdi className="font-medium">{recordName}</bdi>
                ) : (
                  <bdi dir="ltr" className="figures">
                    {entity_id?.slice(0, 8)}
                  </bdi>
                )}
              </>
            );
          },
        },
      ]}
    />
  );
}
