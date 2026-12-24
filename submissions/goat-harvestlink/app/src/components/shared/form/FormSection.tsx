import type { ReactNode } from "react";

/** One of at most three parts of a long form. On wide screens its name stands beside it. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="panel min-w-0 p-4 md:p-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
      {/* A floated legend takes part in the layout like any other element. */}
      <legend className="float-start mb-4 w-full text-lg font-semibold lg:mb-0">
        {title}
      </legend>
      <div className="clear-both flex min-w-0 flex-col gap-5 lg:clear-none">
        {children}
      </div>
    </fieldset>
  );
}
