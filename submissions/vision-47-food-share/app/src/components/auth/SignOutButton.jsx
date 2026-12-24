import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function SignOutButton({ className, onSignedOut }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setIsLoading(true);
    setError("");

    try {
      await signOut();
      onSignedOut?.();
      navigate("/", { replace: true });
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not sign out. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button
        className={className}
        disabled={isLoading}
        onClick={handleSignOut}
        type="button"
      >
        {isLoading ? "Signing out…" : "Sign out"}
      </button>
      {error && (
        <span className="mt-1 text-xs text-red-700" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
