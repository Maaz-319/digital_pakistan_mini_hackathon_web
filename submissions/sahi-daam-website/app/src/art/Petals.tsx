// Marigold petals after a payment. It happens once, at a rare moment, and never covers a control.
const SEEDS = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37) % 100, d: (i * 83) % 900, s: 9 + ((i * 7) % 9), r: (i * 67) % 360, t: 1700 + ((i * 211) % 1300), c: ['#ffb02e', '#ff8a2b', '#ffd45e', '#f2622a'][i % 4]! }))
export const Petals = () => (
  <div className="petals" aria-hidden="true">
    {SEEDS.map((p, i) => (
      <i key={i} style={{ insetInlineStart: `${p.x}%`, width: p.s, height: p.s * 1.5, background: p.c, rotate: `${p.r}deg`, animationDelay: `${p.d}ms`, animationDuration: `${p.t}ms` }} />
    ))}
  </div>
)
