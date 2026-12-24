"use client";

import { useTranslations } from "next-intl";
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

/** Interactive parts of the development gallery. */
export function GalleryDemos() {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">{t("common.more")}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>{t("landing.how.decideTitle")}</DialogTitle>
          <DialogDescription>{t("landing.how.decideText")}</DialogDescription>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t("common.cancel")}</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button>{t("common.save")}</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Button variant="secondary" onClick={() => toast.success(t("common.saved"))}>
        {t("common.save")}
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.error(t("pages.errorTitle"), { duration: Infinity })}
      >
        {t("common.tryAgain")}
      </Button>
    </div>
  );
}
