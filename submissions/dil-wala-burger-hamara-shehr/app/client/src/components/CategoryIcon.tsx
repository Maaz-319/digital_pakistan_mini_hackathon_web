/** One set of 24px outline icons shared by the interface and the map pins. */
export const CATEGORY_PATHS: Record<string, string> = {
  garbage: 'M4 7h16M9.500 7V4.500h5V7M6 7l1 13h10l1-13M10 11v5.500M14 11v5.500',
  road: 'M7.500 4 4 20M16.500 4 20 20M12 4.500v3M12 10.500v3M12 16.500v3',
  water: 'M12 3.500c3.500 4 6 6.900 6 10.300a6 6 0 0 1-12 0c0-3.400 2.500-6.300 6-10.300z',
  sewerage: 'M3 8.500c3-2.500 6 2.500 9 0s6-2.500 9 0M3 13.500c3-2.500 6 2.500 9 0s6-2.500 9 0M3 18.500c3-2.500 6 2.500 9 0s6-2.500 9 0',
  lighting: 'M9 17.500h6M10 20.500h4M8.800 14.500a6 6 0 1 1 6.400 0c-.7.500-.7 1.500-.7 3h-5c0-1.500 0-2.500-.7-3z',
  property: 'M4 20h16M5.500 10h13M12 3.500 4.500 8v2h15V8zM7.500 10v7.500M12 10v7.500M16.500 10v7.500M5 17.500h14',
  other: 'M6 12h.01M12 12h.01M18 12h.01',
};
export const pathFor = (key: string) => CATEGORY_PATHS[key] ?? CATEGORY_PATHS.other;
export function CategoryIcon({ k, size = 20, className }: { k: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={k in CATEGORY_PATHS && k !== 'other' ? 1.8 : 3} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={pathFor(k)} />
    </svg>
  );
}
