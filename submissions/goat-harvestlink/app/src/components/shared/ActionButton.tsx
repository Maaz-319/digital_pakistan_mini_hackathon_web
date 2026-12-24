"use client";

import { unstable_rethrow } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ComponentProps } from "react";
import { toast } from "sonner";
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
import { cn } from "@/lib/utils";
import { fail, type ActionResult, type Failure } from "@/lib/errors";
import { FormError } from "./form/FormMessages";

type ActionButtonProps = {
  /** A verb, repeated on the button that confirms. */
  label: string;
  /** Tells buttons with the same label apart for a screen reader. */
  accessibleName?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  className?: string;
  action: () => Promise<ActionResult>;
  success: string;
  /** Asks first and states the consequence. */
  confirm?: { title: string; text: string };
};

/** Changes one record and says how it went. */
export function ActionButton(props: ActionButtonProps) {
  const { label, accessibleName, variant = "outline", className } = props;
  const { action, success, confirm } = props;
  const t = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [isPending, startTransition] = useTransition();

  function run() {
    setFailure(null);
    startTransition(async () => {
      let result: ActionResult;
      try {
        result = await action();
      } catch (error) {
        unstable_rethrow(error);
        result = fail("NO_CONNECTION");
      }
      if (!result.ok) {
        setFailure(result);
        return;
      }
      setIsOpen(false);
      toast.success(success);
    });
  }

  if (!confirm) {
    return (
      <div className="flex flex-col gap-2">
        <Button
          variant={variant}
          className={className}
          pending={isPending}
          aria-label={accessibleName}
          onClick={run}
        >
          {label}
        </Button>
        <FormError failure={failure} />
      </div>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setFailure(null);
        setIsOpen(open);
      }}
    >
      <DialogTrigger asChild>
        {/* Never stretched, neither by a column nor by a taller button beside it. */}
        <Button
          variant={variant}
          className={cn("self-start", className)}
          aria-label={accessibleName}
        >
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{confirm.title}</DialogTitle>
        <DialogDescription>{confirm.text}</DialogDescription>
        <FormError failure={failure} />
        <DialogFooter>
          {/* First in the order, so focus starts on the safe option. */}
          <DialogClose asChild>
            <Button variant="outline">{t("cancel")}</Button>
          </DialogClose>
          <Button variant="destructive" pending={isPending} onClick={run}>
            {label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
