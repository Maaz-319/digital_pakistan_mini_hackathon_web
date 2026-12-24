"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/shared/ActionButton";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Enums } from "@/lib/supabase/database.types";
import { releaseStorage, respondToStorage } from "../actions";

type BookingActionsProps = {
  id: string;
  status: Enums<"allocation_status">;
  role: "agent" | "storage_provider";
  canPlan: boolean;
  /** Tells the buttons of different rows apart. */
  name: string;
};

export function BookingActions(props: BookingActionsProps) {
  const { id, status, role, canPlan, name } = props;
  const t = useTranslations("storage.bookings");
  const named = (label: string) => `${label}: ${name}`;

  if (status === "approved") {
    return (
      <div className="flex flex-wrap gap-2">
        {role === "agent" && canPlan && (
          <Button asChild variant="outline">
            <Link
              href={{ pathname: "/shipments/new", query: { for: `booking:${id}` } }}
              aria-label={named(t("plan"))}
            >
              {t("plan")}
            </Link>
          </Button>
        )}
        <ActionButton
          label={t("release")}
          accessibleName={named(t("release"))}
          success={t("released")}
          action={() => releaseStorage({ id })}
          confirm={{ title: t("releaseTitle"), text: t("releaseText") }}
        />
      </div>
    );
  }
  if (status !== "requested") return null;
  if (role === "agent") {
    return (
      <ActionButton
        label={t("withdraw")}
        accessibleName={named(t("withdraw"))}
        success={t("withdrawn")}
        action={() => releaseStorage({ id })}
        confirm={{ title: t("withdrawTitle"), text: t("withdrawText") }}
      />
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <ActionButton
        variant="default"
        label={t("approve")}
        accessibleName={named(t("approve"))}
        success={t("approved")}
        action={() => respondToStorage({ id, decision: "accepted" })}
      />
      <ActionButton
        label={t("decline")}
        accessibleName={named(t("decline"))}
        success={t("declined")}
        action={() => respondToStorage({ id, decision: "declined" })}
        confirm={{ title: t("declineTitle"), text: t("declineText") }}
      />
    </div>
  );
}
