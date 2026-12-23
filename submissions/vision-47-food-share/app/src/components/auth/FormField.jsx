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
        className="mb-2 block text-sm font-semibold text-[#344a3a]"
        htmlFor={id}
      >
        {label}
      </label>
      {children({ descriptionId, invalid: Boolean(error) })}
      {error && (
        <p className="mt-1.5 text-sm text-[#a33c36]" id={`${id}-error`}>
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-1.5 text-xs leading-5 text-[#748075]" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
