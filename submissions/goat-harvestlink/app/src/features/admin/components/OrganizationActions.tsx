"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/shared/form/FormMessages";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Failure } from "@/lib/errors";
import type { Enums } from "@/lib/supabase/database.types";
import { setOrganizationStatus } from "../actions";

type OrganizationActionsProps = {
  organization: { id: string; name: string; status: Enums<"org_status"> };
};

export function OrganizationActions({ organization }: OrganizationActionsProps) {
  const t = useTranslations();
  const { id, name, status } = organization;
  const [isOpen, setIsOpen] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [isPending, startTransition] = useTransition();

  function change(next: "approved" | "suspended") {
    setFailure(null);
    startTransition(async () => {
      const result = await setOrganizationStatus({ organizationId: id, status: next });
      if (!result.ok) {
        setFailure(result);
        return;
      }
      setIsOpen(false);
      toast.success(t(`admin.organizations.${next}Toast`, { name }));
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <Button
            pending={isPending && !isOpen}
            aria-label={t("admin.organizations.approveNamed", { name })}
            onClick={() => change("approved")}
          >
            {t("admin.organizations.approve")}
          </Button>
        )}
        {status !== "suspended" && (
          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              setFailure(null);
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="outline"
                aria-label={t("admin.organizations.suspendNamed", { name })}
              >
                {t("admin.organizations.suspend")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>{t("admin.organizations.suspendTitle", { name })}</DialogTitle>
              <DialogDescription>
                {t("admin.organizations.suspendText")}
              </DialogDescription>
              <FormError failure={failure} />
              <DialogFooter>
                {/* First in the document, so the focus starts on the safe option. */}
                <DialogClose asChild>
                  <Button variant="outline">{t("common.cancel")}</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  pending={isPending}
                  onClick={() => change("suspended")}
                >
                  {t("admin.organizations.suspend")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
      {!isOpen && <FormError failure={failure} />}
    </div>
  );
}
