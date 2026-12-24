import { getTranslations } from "next-intl/server";
import { listDealsOf, type Reader } from "../queries";
import { MatchList } from "./MatchList";

type DealsOfProps = { reader: Reader; record: Parameters<typeof listDealsOf>[1] };

/** On the page of a harvest or a requirement: the offers and sales it led to. */
export async function DealsOf({ reader, record }: DealsOfProps) {
  const [t, rows] = await Promise.all([
    getTranslations("matches"),
    listDealsOf(reader, record),
  ]);
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{t("dealsOf")}</h2>
      <MatchList rows={rows} role={reader.role} />
    </section>
  );
}
