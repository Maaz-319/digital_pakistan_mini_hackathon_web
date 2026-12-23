export default function AuthFeedback({ error, success }) {
  if (!error && !success) {
    return null;
  }

  const isError = Boolean(error);

  return (
    <div
      aria-live="polite"
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${
        isError
          ? "border-[#efc5c1] bg-[#fff4f2] text-[#8f302b]"
          : "border-[#cfe0c6] bg-[#f2f7ed] text-[#31583a]"
      }`}
      role={isError ? "alert" : "status"}
    >
      {error || success}
    </div>
  );
}
