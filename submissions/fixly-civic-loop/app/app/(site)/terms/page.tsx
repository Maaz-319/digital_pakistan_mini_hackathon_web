import { LegalPage } from "@/components/LegalPage";
import { BadgeCheck, Gauge, Landmark, Megaphone, Camera, ClipboardCheck, RotateCcw, KeyRound } from "lucide-react";
import { stats } from "@/lib/server/service";
export const metadata = { title: "Terms" };
export const dynamic = "force-dynamic";
export default function Page() {
  const R = stats().rules;
  return (<LegalPage title={<>Terms <em>of use.</em></>} lead="The simple rules for using Fixly."
    cols={2} items={[
      [BadgeCheck, "Report honestly", "Report real problems. Abuse is discarded, and you can appeal to an admin."],
      [Gauge, "Limits", `Up to ${R.dailyLimit} new complaints per person per day, so the feed stays useful.`],
      [Landmark, "Independent platform", "Fixly is not a government service and does not promise that a department will act."],
      [Megaphone, "Public posts", "An admin may publish a short post about an overdue complaint. It never includes names, photos, number plates or exact addresses."],
      [Camera, "Photos you add", "Photos are optional. Add only photos of the problem, and avoid faces and number plates where you can. Location data is removed from every photo."],
      [ClipboardCheck, "Confirming a repair", `Only the person who reported a problem can confirm it is fixed. If you do not answer within ${R.answerHours} hours, an admin reviews the complaint.`],
      [RotateCcw, "Rejected complaints", "If a department rejects your complaint, it must give a reason and you can reopen it. If an admin upholds the rejection, it is final."],
      [KeyRound, "Your account", "Keep your login private. You can delete your account at any time from the Account page."],
    ]} />);
}
