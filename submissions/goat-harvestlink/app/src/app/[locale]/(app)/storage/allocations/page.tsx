import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingsPage } from "@/features/storage/components/BookingsPage";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("storage.tabs");
  return { title: t("bookings") };
}

type Props = PageProps<"/[locale]/storage/allocations">;

async function Allocations({ searchParams }: Pick<Props, "searchParams">) {
  const { organization } = await requirePageRole("agent");
  return (
    <BookingsPage organization={organization} role="agent" search={await searchParams} />
  );
}

export default function StorageAllocationsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Allocations searchParams={searchParams} />
    </Suspense>
  );
}
