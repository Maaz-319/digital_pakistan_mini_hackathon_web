import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';

/** A search box that waits until typing stops before it searches. */
export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [text, setText] = useState(value);
  useEffect(() => {
    if (text.trim() === value) return;
    const h = setTimeout(() => onChange(text.trim()), 300);
    return () => clearTimeout(h);
  }, [text, value, onChange]);
  return (
    <label className="relative block min-w-56 flex-1">
      <span className="sr-only">{label}</span>
      <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" className="field min-h-10! py-1.5! ps-9!" placeholder={label} value={text} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}
export function Pick({ label, value, onChange, options, all = 'All' }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; all?: string }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select className="field min-h-10! min-w-40 py-1.5! text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
