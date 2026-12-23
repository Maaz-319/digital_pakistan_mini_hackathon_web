import { Link } from "react-router-dom";

export default function PagePlaceholder({
  eyebrow = "FoodShare Pakistan",
  title,
  description,
  actions = [],
}) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-600">{description}</p>
        <div className="mt-6 inline-flex rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-800">
          Page scaffold — functionality will be added next
        </div>
        {actions.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3">
            {actions.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-900"
              >
                {action.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
