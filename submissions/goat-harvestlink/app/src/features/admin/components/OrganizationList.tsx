import { useLocale, useTranslations } from "next-intl";
import { DataTable } from "@/components/shared/DataTable";
import { DateText } from "@/components/shared/DateText";
import { SampleTag } from "@/components/shared/SampleTag";
import { localizeName } from "@/features/reference/queries";
import type { OrganizationRow } from "../queries";
import { OrganizationActions } from "./OrganizationActions";

export function OrganizationList({ rows }: { rows: OrganizationRow[] }) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <DataTable
      label={t("nav.organizations")}
      rows={rows}
      rowKey={({ id }) => id}
      columns={[
        {
          header: t("account.organization"),
          cell: ({ name, is_sample }) => (
            <span className="inline-flex flex-wrap items-center gap-2">
              <bdi className="font-medium">{name}</bdi>
              {is_sample && <SampleTag />}
            </span>
          ),
        },
        {
          header: t("account.name"),
          cell: ({ profiles }) =>
            profiles.map(({ full_name }, index) => (
              <span key={index} className="block">
                <bdi>{full_name}</bdi>
              </span>
            )),
        },
        { header: t("account.role"), cell: ({ kind }) => t(`roles.${kind}`) },
        {
          header: t("auth.fields.town"),
          cell: ({ location }) => (location ? localizeName(location, locale) : "–"),
        },
        {
          header: t("auth.fields.phone"),
          cell: ({ contact_phone }) =>
            contact_phone ? (
              <bdi dir="ltr" className="figures">
                {contact_phone}
              </bdi>
            ) : (
              "–"
            ),
        },
        {
          header: t("admin.organizations.registered"),
          cell: ({ created_at }) => <DateText value={created_at} />,
        },
        {
          header: t("common.actions"),
          isWide: true,
          cell: ({ id, name, status }) => (
            <OrganizationActions organization={{ id, name, status }} />
          ),
        },
      ]}
    />
  );
}
