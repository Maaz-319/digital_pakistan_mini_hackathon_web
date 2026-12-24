"use client";

import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Toaster as Sonner } from "sonner";

import { useDirection } from "@/components/ui/direction";

function Toaster() {
  const t = useTranslations("common");
  const direction = useDirection();

  return (
    <Sonner
      theme="light"
      dir={direction}
      position={direction === "rtl" ? "top-left" : "top-right"}
      duration={5000}
      containerAriaLabel={t("notifications")}
      closeButton
      icons={{
        success: <CircleCheck className="size-5 text-good" />,
        info: <Info className="size-5 text-active" />,
        warning: <TriangleAlert className="size-5 text-waiting" />,
        error: <CircleX className="size-5 text-problem" />,
        loading: <LoaderCircle className="size-5 animate-spin" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: t("close"),
        classNames: {
          toast: "!rounded-lg !border-border !bg-popover !shadow-overlay",
          title: "!text-sm !leading-[inherit] !text-popover-foreground",
        },
      }}
    />
  );
}

export { Toaster };
