import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type Column<Row> = {
  /** Unique in the table. */
  header: string;
  cell: (row: Row) => ReactNode;
  /** Numbers stand at the end, so that they line up. */
  isNumber?: boolean;
  /** Uses the full width of the card on phones, for example for buttons. */
  isWide?: boolean;
};

type DataTableProps<Row> = {
  /** Describes the table to a screen reader. */
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string | number;
};

/** A table from 768 px. On phones each row becomes a card with the same data. */
export function DataTable<Row>({ label, columns, rows, rowKey }: DataTableProps<Row>) {
  return (
    <div className="overflow-hidden md:panel">
      <Table aria-label={label} className="max-md:block">
        <TableHeader className="max-md:hidden">
          <TableRow className="hover:bg-transparent">
            {columns.map(({ header, isNumber }) => (
              <TableHead key={header} className={isNumber ? "text-end" : undefined}>
                {header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="max-md:flex max-md:flex-col max-md:gap-3 max-md:[&_tr:last-child]:border">
          {rows.map((row) => (
            <TableRow
              key={rowKey(row)}
              className="relative max-md:grid max-md:grid-cols-2 max-md:gap-x-4 max-md:gap-y-3 max-md:panel max-md:p-4"
            >
              {columns.map(({ header, cell, isNumber, isWide }, index) => (
                <TableCell
                  key={header}
                  className={cn(
                    "min-w-0 break-words max-md:block max-md:p-0",
                    // The name of the record is the title of its card.
                    index === 0 &&
                      "max-md:col-span-2 max-md:border-b max-md:pb-3 max-md:text-base",
                    isWide && "max-md:col-span-2",
                    isNumber && "md:text-end",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs text-muted-foreground md:hidden",
                      index === 0 ? "sr-only" : "block",
                    )}
                  >
                    {header}
                  </span>
                  {cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
