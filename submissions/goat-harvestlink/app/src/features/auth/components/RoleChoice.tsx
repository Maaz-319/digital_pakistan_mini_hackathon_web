import { ClipboardList, Truck, Warehouse, Wheat, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { FieldError } from "@/components/shared/form/FormMessages";
import type { ValidationKey } from "@/lib/errors";
import { publicRoles, type PublicRole } from "../schema";

const roleIcons: Record<PublicRole, LucideIcon> = {
  agent: Wheat,
  buyer: ClipboardList,
  storage_provider: Warehouse,
  transport_provider: Truck,
};

export function RoleChoice({ error }: { error?: ValidationKey }) {
  const t = useTranslations();
  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={error ? "role-note" : undefined}
    >
      <legend className="mb-2 text-sm font-medium">{t("auth.signUp.role")}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {publicRoles.map((role) => {
          const Icon = roleIcons[role];
          return (
            <label
              key={role}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-input bg-card p-3 has-checked:border-primary has-checked:bg-good-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="role"
                value={role}
                aria-describedby={`role-${role}`}
                className="mt-1 size-4 shrink-0 accent-primary"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{t(`roles.${role}`)}</span>
                <span id={`role-${role}`} className="text-sm text-muted-foreground">
                  {t(`auth.signUp.roleText.${role}`)}
                </span>
              </span>
              <Icon
                aria-hidden
                className="size-5 shrink-0 text-primary"
                strokeWidth={1.75}
              />
            </label>
          );
        })}
      </div>
      {error && <FieldError id="role-note" error={error} />}
    </fieldset>
  );
}
