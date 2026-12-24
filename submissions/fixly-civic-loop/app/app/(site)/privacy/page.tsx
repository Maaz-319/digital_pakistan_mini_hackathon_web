import { LegalPage } from "@/components/LegalPage";
import { EyeOff, Camera, MapPin, Sparkles, Mail, Trash2, Ban } from "lucide-react";
export const metadata = { title: "Privacy" };
export default function Page() {
  return (<LegalPage title={<>Privacy, <em>in plain words.</em></>} lead="What Fixly keeps, who can see it and how to delete it."
    glance={[[EyeOff, "Your name stays private"], [Camera, "Photos are never published"], [Ban, "No marketing email"]]}
    items={[
      [EyeOff, "Who sees your name", "You and the platform admin. Departments and other citizens never see it."],
      [Camera, "Photos", "Photos are private. They are visible to you, the assigned department and the admin. Location data is removed from every photo before it is stored. Photos are never published."],
      [MapPin, "Locations", "Public maps show complaint positions rounded to about 50 metres."],
      [Sparkles, "AI", "When an AI service is switched on, the report screen sends your text and your first photo (shrunk, with all metadata removed) to it to suggest a category. Nothing else about you is sent. When it is off, simple built-in rules read the text on our server. You can always choose the category yourself.", 2],
      [Mail, "Email", "We use your email to confirm your account, reset a password and send invitations. We do not send marketing."],
      [Trash2, "Deleting your account", "Use Account, then Delete my account. Your account is closed and you are logged out everywhere. Your name is removed from public pages and complaints still waiting for a department are withdrawn. Fixly keeps the details you gave us (name, email, phone, your complaints) in a private archive and does not show them to anyone else.", 3],
    ]} />);
}
