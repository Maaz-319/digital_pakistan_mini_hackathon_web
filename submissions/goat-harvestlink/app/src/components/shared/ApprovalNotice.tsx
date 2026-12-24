import { useTranslations } from "next-intl";
import type { Session } from "@/lib/auth/session";

/** Explains why a list has no buttons. Nothing for an approved organization. */
export function ApprovalNotice({ status }: Pick<Session["organization"], "status">) {
  const t = useTranslations("account");
  if (status === "approved") return null;
  return (
    <p className="rounded-md bg-waiting-tint px-4 py-2 text-sm text-waiting">
      {t(`${status}Text`)}
    </p>
  );
}
