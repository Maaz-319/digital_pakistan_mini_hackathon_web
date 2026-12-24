export default function AuthRouteStatus({
  error = "",
  onRetry,
  message = "Checking your account…",
}) {
  return (
    <section
      aria-live="polite"
      className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-12 md:pt-32"
      role={error ? "alert" : "status"}
    >
      <div className="rounded-[2rem] border border-ink/10 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
          {error ? "Account access needs attention" : "Checking your account"}
        </h1>
        <p className="mt-3 leading-7 text-ink/75">{error || message}</p>
        {error && onRetry && (
          <button
            className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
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
