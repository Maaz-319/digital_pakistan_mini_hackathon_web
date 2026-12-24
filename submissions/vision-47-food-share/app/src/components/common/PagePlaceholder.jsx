import { Link } from "react-router-dom";

export default function PagePlaceholder({
  eyebrow,
  title,
  description,
  actions = [],
}) {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
      <div className="rounded-[2rem] border border-ink/10 bg-white p-8 shadow-sm sm:p-10">
        {eyebrow && (
          <p className="inline-flex rounded-full bg-butter px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 leading-7 text-ink/75">{description}</p>
        )}
        {actions.length > 0 && (
          <div className="mt-7 flex flex-wrap gap-3">
            {actions.map((action) => (
              <Link
                className="inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
                key={action.to}
                to={action.to}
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
