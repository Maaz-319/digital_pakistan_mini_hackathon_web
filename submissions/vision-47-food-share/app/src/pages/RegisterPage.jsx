import PagePlaceholder from "../components/common/PagePlaceholder.jsx";

export default function RegisterPage() {
  return (
    <PagePlaceholder
      title="Create an account"
      description="Registration and role selection will be added in a later step."
      actions={[{ to: "/login", label: "Already registered? Login" }]}
    />
  );
}
