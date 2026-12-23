import PagePlaceholder from "../components/common/PagePlaceholder.jsx";

export default function NotFoundPage() {
  return (
    <PagePlaceholder
      eyebrow="404"
      title="We couldn't find that page."
      description="The link may be incorrect, or the page may have moved."
      actions={[{ to: "/", label: "Return home" }]}
    />
  );
}
