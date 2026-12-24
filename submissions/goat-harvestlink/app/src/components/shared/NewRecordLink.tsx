import { Plus } from "lucide-react";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { requirePageSession } from "@/lib/auth/session";

type NewRecordLinkProps = { href: string; label: string };

async function ApprovedLink({ href, label }: NewRecordLinkProps) {
  const { organization } = await requirePageSession();
  if (organization.status !== "approved") return null;
  return (
    <Button asChild className="self-start">
      <Link href={href}>
        <Plus aria-hidden />
        {label}
      </Link>
    </Button>
  );
}

/** The main action of a list. Only approved businesses can add records. */
export function NewRecordLink(props: NewRecordLinkProps) {
  return (
    <Suspense fallback={null}>
      <ApprovedLink {...props} />
    </Suspense>
  );
}
