const iconPaths = {
  arrow: (
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  ),
  basket: (
    <>
      <path d="m4 10 2 10h12l2-10H4Z" />
      <path d="m8 10 4-6 4 6" />
      <path d="M9 14v2M12 14v2M15 14v2" />
    </>
  ),
  bread: (
    <>
      <path d="M4 10a4 4 0 0 1 4-4c1.4 0 2.5.6 3.2 1.6A4.4 4.4 0 0 1 15 6a5 5 0 0 1 5 5v8H4v-9Z" />
      <path d="M9 10v1M14 9v1M9 15v1M15 14v1" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 4 4L19 6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  heart: (
    <>
      <path d="M20.8 8.6c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.8 2.3Z" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 4c-9 0-15 3.6-15 10a6 6 0 0 0 6 6c6.4 0 10-6 9-16Z" />
      <path d="M4 21c3-5 7-8 12-11" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  people: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  plate: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M21 3v7M19 3v7M17 3v7M19 10v11" />
    </>
  ),
  produce: (
    <>
      <path d="M12 8c-5-5-10-1-8 5 1 4 4 7 8 7s7-3 8-7c2-6-3-10-8-5Z" />
      <path d="M12 8c0-3 2-5 5-5M12 8c-2-2-4-3-6-2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
      <path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1 1-2.5Z" />
    </>
  ),
};

export default function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {iconPaths[name]}
    </svg>
  );
}
