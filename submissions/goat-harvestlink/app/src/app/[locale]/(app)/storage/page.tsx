import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FindStorage } from "@/features/storage/components/FindStorage";
import { MyFacilities } from "@/features/storage/components/MyFacilities";
import { requirePageMember } from "@/lib/auth/session";
import { pageSchema } from "@/lib/pagination";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("storage") };
}

type Props = PageProps<"/[locale]/storage">;

/** Storage to find for an agent, or an owner's own storage. */
async function Storage({ searchParams }: Pick<Props, "searchParams">) {
  const { organization, role } = await requirePageMember("agent", "storage_provider");
  const search = await searchParams;
  return role === "agent" ? (
    <FindStorage organization={organization} search={search} />
  ) : (
    <MyFacilities organization={organization} page={pageSchema.parse(search.page)} />
  );
}

export default function StoragePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Storage searchParams={searchParams} />
    </Suspense>
  );
}
