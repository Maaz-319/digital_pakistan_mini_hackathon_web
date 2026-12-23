import PagePlaceholder from "../components/common/PagePlaceholder.jsx";

export default function ReceiverDashboardPage() {
  return (
    <PagePlaceholder
      eyebrow="Receiver"
      title="Receiver dashboard"
      description="A future home for finding food, managing requests, and confirming pickups."
      actions={[{ to: "/donations", label: "Browse available donations" }]}
    />
  );
}
