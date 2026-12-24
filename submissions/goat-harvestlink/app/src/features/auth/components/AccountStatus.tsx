import { Clock, ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { Session } from "@/lib/auth/session";

/** The home of an account that is waiting for approval or suspended. */
export function AccountStatus({ session }: { session: Session }) {
  const t = useTranslations();
  const { organization, role, fullName } = session;
  const state = organization.status === "suspended" ? "suspended" : "pending";

  return (
    <>
      <EmptyState
        icon={state === "suspended" ? ShieldAlert : Clock}
        headingLevel="h1"
        title={t(`account.${state}Title`)}
        description={t(`account.${state}Text`)}
      />
      <dl className="grid gap-4 panel p-4 sm:grid-cols-2 md:p-6">
        <div>
          <dt className="text-sm text-muted-foreground">{t("account.organization")}</dt>
          <dd className="font-medium break-words">
            <bdi>{organization.name}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t("account.status")}</dt>
          <dd>
            <StatusBadge status={`organization.${organization.status}`} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t("account.name")}</dt>
          <dd className="font-medium break-words">
            <bdi>{fullName}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t("account.role")}</dt>
          <dd className="font-medium">{t(`roles.${role}`)}</dd>
        </div>
      </dl>
    </>
  );
}
