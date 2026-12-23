import { useParams } from "react-router-dom";
import PagePlaceholder from "../components/common/PagePlaceholder.jsx";

export default function DonationDetailsPage() {
  const { donationId } = useParams();

  return (
    <PagePlaceholder
      title="Donation details"
      description={`Details for donation ${donationId} will be shown here when donation data is connected.`}
      actions={[{ to: "/donations", label: "Back to donations" }]}
    />
  );
}
