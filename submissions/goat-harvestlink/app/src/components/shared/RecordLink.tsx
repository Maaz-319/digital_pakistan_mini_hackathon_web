import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";

/** The name of a record in a table. The whole row opens it. */
export function RecordLink(
  props: Pick<ComponentProps<typeof Link>, "href" | "children">,
) {
  return (
    <Link
      {...props}
      className="font-semibold text-primary underline-offset-4 after:absolute after:inset-0 hover:underline"
    />
  );
}
