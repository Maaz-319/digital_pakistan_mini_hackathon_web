import PagePlaceholder from "../components/common/PagePlaceholder.jsx";

export default function LoginPage() {
  return (
    <PagePlaceholder
      title="Login"
      description="The login screen will be implemented after the authentication provider is configured."
      actions={[{ to: "/register", label: "Create an account" }]}
    />
  );
}
