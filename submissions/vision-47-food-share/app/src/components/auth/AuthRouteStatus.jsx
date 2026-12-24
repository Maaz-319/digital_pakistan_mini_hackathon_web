export default function AuthRouteStatus({
  error = "",
  onRetry,
  message = "Checking your account…",
}) {
  return (
    <section
      aria-live="polite"
      className="mx-auto max-w-3xl px-5 py-16 sm:px-8"
      role={error ? "alert" : "status"}
    >
      <div className="rounded-3xl border border-[#dce3da] bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-[#193a2d]">
          {error ? "Account access needs attention" : "Checking your account"}
        </h1>
        <p className="mt-3 leading-7 text-[#526258]">{error || message}</p>
        {error && onRetry && (
          <button
            className="mt-6 rounded-full bg-[#1f4937] px-5 py-3 text-sm font-semibold text-white hover:bg-[#163829]"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        )}
      </div>
    </section>
  );
}
