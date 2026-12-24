export default function AuthFeedback({ error, success }) {
  if (!error && !success) {
    return null;
  }

  const isError = Boolean(error);

  return (
    <div
      aria-live="polite"
      className={`rounded-2xl border px-4 py-3 text-sm font-medium leading-6 ${
        isError
          ? "border-tomato bg-peach/40 text-ink"
          : "border-ink/20 bg-lime/50 text-ink"
      }`}
      role={isError ? "alert" : "status"}
    >
      {error || success}
    </div>
  );
}
