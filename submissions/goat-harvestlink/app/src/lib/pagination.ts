import { z } from "zod";

export const PAGE_SIZE = 20;

/** The page number from the address. Anything unusable means the first page. */
export const pageSchema = z.coerce.number().int().min(1).max(100_000).catch(1);

/** First and last row for a Supabase range() call. */
export function pageRange(page: number): [from: number, to: number] {
  return [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1];
}

export type Page<Row> = { rows: Row[]; pageCount: number };

type ListResult<Row> = {
  data: Row[] | null;
  count: number | null;
  error: { code: string } | null;
};

/** PostgREST answers PGRST103 for a page after the last one, which is just empty. */
export function readPage<Row>({ data, count, error }: ListResult<Row>): Page<Row> {
  if (error && error.code !== "PGRST103") {
    throw new Error(`Could not read a list (${error.code})`);
  }
  return { rows: data ?? [], pageCount: Math.ceil((count ?? 0) / PAGE_SIZE) };
}
