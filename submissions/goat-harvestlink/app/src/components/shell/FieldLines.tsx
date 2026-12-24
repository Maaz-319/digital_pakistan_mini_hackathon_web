/** Ploughed rows, the only ornament of the product. It stands behind text on dark green. */
export function FieldLines() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 600"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      className="pointer-events-none absolute inset-0 -z-10 size-full stroke-sidebar-accent opacity-10"
    >
      {Array.from({ length: 17 }, (_, index) => {
        const end = (index - 8) * 170 + 400;
        const start = (index - 8) * 22 + 400;
        return (
          <path
            key={index}
            d={`M${start} 230Q${(start + end) / 2 - (index - 8) * 24} 360 ${end} 600`}
            strokeWidth="3"
          />
        );
      })}
      <path d="M0 230Q400 190 800 230" strokeWidth="3" />
    </svg>
  );
}
