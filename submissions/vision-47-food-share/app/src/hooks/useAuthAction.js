import { useState } from "react";

export default function useAuthAction() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function run(action, successMessage) {
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await action();
      setSuccess(
        typeof successMessage === "function"
          ? successMessage(result)
          : successMessage,
      );
      return result;
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Something went wrong. Please try again.",
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  function clearFeedback() {
    setError("");
    setSuccess("");
  }

  return { isLoading, error, success, run, clearFeedback };
}
