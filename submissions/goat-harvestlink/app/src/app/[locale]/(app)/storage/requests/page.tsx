import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingsPage } from "@/features/storage/components/BookingsPage";
import { requirePageRole } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("storage.tabs");
  return { title: t("requests") };
}

type Props = PageProps<"/[locale]/storage/requests">;

async function Requests({ searchParams }: Pick<Props, "searchParams">) {
  const { organization } = await requirePageRole("storage_provider");
  return (
    <BookingsPage
      organization={organization}
      role="storage_provider"
      search={await searchParams}
    />
  );
}

export default function StorageRequestsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Requests searchParams={searchParams} />
    </Suspense>
  );
}
