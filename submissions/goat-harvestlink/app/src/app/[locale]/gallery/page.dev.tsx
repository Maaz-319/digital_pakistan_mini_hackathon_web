import { CircleAlert, Wheat } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { DateText } from "@/components/shared/DateText";
import { EmptyState } from "@/components/shared/EmptyState";
import { EstimateLabel } from "@/components/shared/EstimateLabel";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { Quantity } from "@/components/shared/Quantity";
import { SampleTag } from "@/components/shared/SampleTag";
import { statusTones, type StatusKey } from "@/components/shared/status";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LanguageSwitcher } from "@/components/shell/LanguageSwitcher";
import { userRoles } from "@/components/shell/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { GalleryDemos } from "./GalleryDemos";

const variants = ["default", "secondary", "outline", "ghost", "destructive"] as const;
const statuses = Object.keys(statusTones) as StatusKey[];

/** Component names are code, so they stay in English. */
function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <h2 lang="en" dir="ltr" className="font-sans text-lg font-semibold">
        {name}
      </h2>
      {children}
    </section>
  );
}

/** Development only: the build ignores files named page.dev.tsx. */
export default function GalleryPage() {
  const t = useTranslations();

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 md:px-6">
      <LanguageSwitcher />
      <PageHeader
        title="Component gallery"
        description={t("landing.how.compareText")}
        action={<Button>{t("common.save")}</Button>}
      />
      <Group name="Button">
        <div className="flex flex-wrap gap-3">
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {t("common.save")}
            </Button>
          ))}
          <Button pending>{t("common.save")}</Button>
          <Button disabled>{t("common.save")}</Button>
        </div>
      </Group>
      <Group name="Dialog and Toast">
        <GalleryDemos />
      </Group>
      <Group name="StatusBadge">
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </Group>
      <Group name="Money, Quantity, DateText, EstimateLabel, SampleTag">
        <div className="flex flex-col items-start gap-3">
          <span className="text-figure font-semibold">
            <EstimateLabel kind="estimate">
              <Money amount={482_155.55} />
            </EstimateLabel>
          </span>
          <EstimateLabel kind="confirmed">
            <Money amount={476_939.93} showPaisa />
          </EstimateLabel>
          <Money amount={2190} per="maund" />
          <Quantity quantityKg={10_000} unit="maund" />
          <Quantity quantityKg={1000} unit="tonne" />
          <Quantity quantityKg={10_000} unit="kg" />
          <DateText value="2026-12-23" />
          <SampleTag />
        </div>
      </Group>
      <Group name="Input">
        <div className="flex max-w-[640px] flex-col gap-5">
          <div className="flex flex-col gap-1">
            <Label htmlFor="search">{t("common.search")}</Label>
            <Input id="search" />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="invalid">{t("landing.example.offer")}</Label>
            <Input id="invalid" aria-invalid aria-describedby="invalid-error" />
            <p
              id="invalid-error"
              className="flex items-center gap-2 text-sm text-destructive"
            >
              <CircleAlert aria-hidden className="size-5 shrink-0" />
              {t("common.tryAgain")}
            </p>
          </div>
        </div>
      </Group>
      <Group name="Table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("nav.shipments")}</TableHead>
              <TableHead className="text-end">{t("landing.example.net")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(["shipment.assigned", "shipment.delivered"] as const).map((status) => (
              <TableRow key={status}>
                <TableCell>
                  <StatusBadge status={status} />
                </TableCell>
                <TableCell className="text-end">
                  <Money amount={476_939.93} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Group>
      <Group name="Skeleton">
        <Skeleton className="h-24 w-full" />
      </Group>
      <Group name="EmptyState">
        <EmptyState
          icon={Wheat}
          title={t("nav.harvests")}
          description={t("landing.how.registerText")}
          action={<Button>{t("landing.how.registerTitle")}</Button>}
        />
      </Group>
      <Group name="AppShell">
        <ul className="flex flex-wrap gap-4">
          {userRoles.map((role) => (
            <li key={role}>
              <Link
                href={`/gallery/shell/${role}`}
                lang="en"
                className="font-sans underline"
              >
                {role}
              </Link>
            </li>
          ))}
        </ul>
      </Group>
    </main>
  );
}
