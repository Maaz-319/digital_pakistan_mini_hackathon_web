export default function FormField({
  id,
  label,
  error,
  hint,
  children,
}) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label
        className="mb-2 block text-sm font-semibold text-ink"
        htmlFor={id}
      >
        {label}
      </label>
      {children({ descriptionId, invalid: Boolean(error) })}
      {error && (
        <p className="mt-1.5 text-sm font-medium text-tomato" id={`${id}-error`}>
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-1.5 text-xs leading-5 text-ink/60" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
