// One small drawing for every item in the catalogue. They share a light from the upper left, like fruit under a stall lamp.
import { memo, useId, type ReactNode } from 'react'

type C = readonly [light: string, mid: string, dark: string]
type Draw = (f: string, c: C) => ReactNode
const LEAF = '#3fa45b'
const DARK_LEAF = '#1d6f3b'
const shine = (x = 23, y = 24, rx = 7, ry = 4.500, r = -32) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity="0.62" transform={`rotate(${r} ${x} ${y})`} />
const leaf = (x: number, y: number, r: number, s = 1, fill = LEAF) => <path d="M0 0C4-9 13-11 20-8 17 0 9 5 0 0Z" fill={fill} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />
const stem = (d = 'M32 17c0-4 1-7 3-9') => <path d={d} stroke="#6b4a22" strokeWidth="2.6" strokeLinecap="round" fill="none" />
const tops = (x: number, y: number) => (
  <g>
    {leaf(x, y, -96, 0.95, DARK_LEAF)}
    {leaf(x, y, -58, 0.9)}
    {leaf(x, y, -130, 0.9)}
  </g>
)

const round =
  (rx = 21, ry = 20, cy = 36, more?: ReactNode): Draw =>
  (f) => (
    <>
      <ellipse cx="32" cy={cy} rx={rx} ry={ry} fill={f} />
      {shine(32 - rx * 0.42, cy - ry * 0.5)}
      {more}
    </>
  )
const citrus = round(21, 20, 36, (
  <>
    {[[36, 44], [42, 38], [30, 48], [44, 46], [38, 33]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="0.9" fill="#000" opacity="0.16" />
    ))}
    {stem('M32 17v-3')}
    {leaf(32, 15, -14, 0.9)}
  </>
))
const calyx = <path d="M32 19l-11-3 7 6-6 5 9-3 1 7 3-7 9 3-6-5 7-6-11 3-1-8z" fill={DARK_LEAF} />
const long =
  (w: number, more?: ReactNode, r = 38): Draw =>
  (f) => (
    <g transform={`rotate(${r} 32 34)`}>
      <rect x={32 - w / 2} y="8" width={w} height="50" rx={w / 2} fill={f} />
      <rect x={32 - w * 0.3} y="14" width={w * 0.18} height="30" rx="2" fill="#fff" opacity="0.45" />
      {more}
    </g>
  )
const cone =
  (w: number): Draw =>
  (f) => (
    <g transform="rotate(32 32 34)">
      {tops(32, 18)}
      <path d={`M${32 - w} 22Q32 13 ${32 + w} 22C${32 + w} 38 36 54 32 61 28 54 ${32 - w} 38 ${32 - w} 22Z`} fill={f} />
      <path d={`M${32 - w + 3} 30h6M${32 + w - 9} 38h5M${32 - w + 5} 45h4`} stroke="#000" strokeOpacity="0.16" strokeWidth="1.6" strokeLinecap="round" />
      <path d={`M${32 - w * 0.55} 24c0 9 1 16 3 22`} stroke="#fff" strokeOpacity="0.5" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </g>
  )
const bulb: Draw = (f) => (
  <>
    <path d="M32 8c1 6 3 9 9 12 8 4 13 10 13 18 0 11-10 18-22 18s-22-7-22-18c0-8 5-14 13-18 6-3 8-6 9-12Z" fill={f} />
    <path d="M32 18c-10 6-13 14-11 36M32 18c10 6 13 14 11 36M32 18v38" stroke="#fff" strokeOpacity="0.32" strokeWidth="1.5" fill="none" />
    {shine(21, 32, 6, 4)}
  </>
)
const lumps =
  (spots: [number, number, number, number][], eyes = true): Draw =>
  (f) => (
    <>
      {spots.map(([x, y, rx, ry], i) => (
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={f} />
      ))}
      {eyes && [[26, 40], [38, 34], [42, 44], [31, 30]].map(([x, y]) => <ellipse key={`${x}`} cx={x} cy={y} rx="1.8" ry="1.1" fill="#000" opacity="0.2" />)}
      {shine(24, 27, 6, 3.500)}
    </>
  )
const greens: Draw = (f, c) => (
  <>
    <path d="M32 58C31 46 30 36 32 24M32 50c-8-6-12-12-14-20M32 50c8-6 12-12 14-20" stroke={c[0]} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <path d="M32 8c9 6 11 15 0 25-11-10-9-19 0-25Z" fill={f} />
    <path d="M14 18c11 0 16 7 13 20-12-2-17-10-13-20ZM50 18c-11 0-16 7-13 20 12-2 17-10 13-20Z" fill={f} />
    <path d="M32 12v18M17 21l9 14M47 21l-9 14" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.3" />
  </>
)
const heap =
  (grain: number): Draw =>
  (f, c) => (
    <>
      <path d="M9 40C16 20 25 14 32 14s16 6 23 26Z" fill={f} />
      {Array.from({ length: 16 }, (_, i) => (
        <ellipse key={i} cx={18 + ((i * 11) % 29)} cy={24 + ((i * 7) % 14)} rx={grain} ry={grain * 0.62} fill={i % 2 ? c[0] : c[2]} opacity="0.72" transform={`rotate(${i * 40} ${18 + ((i * 11) % 29)} ${24 + ((i * 7) % 14)})`} />
      ))}
      <path d="M6 38h52c-1 13-10 20-26 20S7 51 6 38Z" fill="#e9f5ef" />
      <path d="M6 38h52l-.7 4H6.700Z" fill="#fff" />
      <path d="M13 46c2 5 6 7 11 8" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" />
      <path d="M10 45c12 3 32 3 44 0" stroke="#0b7a5b" strokeWidth="2" fill="none" opacity="0.8" />
    </>
  )
const cluster: Draw = (f) => (
  <>
    {stem('M32 14c0-4 2-6 4-8')}
    {leaf(33, 13, -6, 0.9)}
    {[[22, 22], [32, 20], [42, 22], [17, 31], [27, 31], [37, 31], [47, 31], [22, 40], [32, 41], [42, 40], [27, 50], [37, 50], [32, 57]].map(([x, y]) => (
      <g key={`${x}${y}`}>
        <circle cx={x} cy={y} r="6.400" fill={f} />
        <circle cx={x! - 2} cy={y! - 2.500} r="1.700" fill="#fff" opacity="0.7" />
      </g>
    ))}
  </>
)
const pack =
  (label: ReactNode): Draw =>
  (f) => (
    <>
      <path d="M15 12h34l3 6v36a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V18Z" fill={f} />
      <path d="M12 18h40l-3-6H15Z" fill="#fff" opacity="0.35" />
      {label}
      <path d="M17 22v30" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" opacity="0.45" />
    </>
  )
const bottle =
  (cap: string, label: ReactNode): Draw =>
  (f) => (
    <>
      <rect x="26" y="5" width="12" height="8" rx="2" fill={cap} />
      <path d="M27 13h10c0 7 9 8 9 18v23a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V31c0-10 9-11 9-18Z" fill={f} />
      {label}
      <path d="M23 32v20" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </>
  )

const RED: C = ['#ff9a80', '#e8321f', '#8e1208']
const ORANGE: C = ['#ffd08a', '#ff8a1c', '#b84a00']
const LIME: C = ['#d6f5a0', '#7cc142', '#336d17']
const GREEN: C = ['#9fe08a', '#37923f', '#12501f']
const BROWN: C = ['#e8bd8b', '#a8713c', '#5a3414']
const CREAM: C = ['#fffdf2', '#efe0b8', '#b59b62']

const ART: Record<string, [Draw, C]> = {
  tomato: [round(23, 19, 37, calyx), RED],
  onion: [bulb, ['#f7a8c4', '#b52a5e', '#5c0d2c']],
  garlic: [bulb, ['#fffef8', '#eadfd0', '#a3907c']],
  potato: [lumps([[32, 36, 23, 17]]), ['#f4d9a4', '#c79a55', '#7a5522']],
  ginger: [lumps([[28, 40, 17, 10], [44, 32, 10, 8], [22, 28, 8, 10], [40, 48, 9, 7]], false), ['#f6dca6', '#cf9f58', '#805621']],
  chilli: [(f) => (<>{stem('M46 14c3-3 4-4 6-8')}<path d="M40 14c7-3 12 2 11 9C48 42 32 56 10 57 27 49 35 36 36 22c0-4 1-7 4-8Z" fill={f} /><path d="M42 20c0 14-8 24-18 31" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" opacity="0.5" fill="none" /></>), GREEN],
  cauliflower: [(f, c) => (<><path d="M8 34C6 48 16 58 32 58s26-10 24-24C46 42 18 42 8 34Z" fill={DARK_LEAF} /><path d="M12 40c2 10 9 15 20 15s18-5 20-15" fill={LEAF} />{[[20, 30], [32, 24], [44, 30], [26, 36], [38, 36], [32, 32], [16, 36], [48, 36]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="8.500" fill={f} stroke={c[2]} strokeOpacity="0.25" />)}</>), CREAM],
  cabbage: [round(23, 21, 35, <path d="M32 56C30 40 32 28 32 15M32 44c-9-3-14-9-17-16M32 44c9-3 14-9 17-16M32 32c-5-2-8-6-10-11M32 32c5-2 8-6 10-11" stroke="#f4ffe0" strokeOpacity="0.75" strokeWidth="1.700" fill="none" strokeLinecap="round" />), LIME],
  peas: [(f, c) => (<g transform="rotate(-24 32 34)"><path d="M4 32c12-14 44-14 56 0-12 14-44 14-56 0Z" fill={c[2]} />{[16, 25.500, 35, 44.500].map((x) => <g key={x}><circle cx={x + 1.500} cy="32" r="6.600" fill={f} /><circle cx={x - 0.500} cy="29.500" r="1.800" fill="#fff" opacity="0.75" /></g>)}<path d="M4 32C16 44 48 44 60 32c-10 16-46 16-56 0Z" fill={LEAF} /></g>), ['#dcffa6', '#79c93e', '#2c7a22']],
  carrot: [cone(10), ORANGE],
  radish: [cone(8), ['#ffffff', '#f3ece4', '#b8aa9c']],
  turnip: [(f, c) => (<>{tops(32, 20)}<path d="M32 18c14 0 22 7 22 17 0 11-10 17-19 19l-3 7-3-7c-9-2-19-8-19-19 0-10 8-17 22-17Z" fill={f} /><path d="M10 35c0-10 8-17 22-17s22 7 22 17c-12-5-32-5-44 0Z" fill={c[2]} opacity="0.75" />{shine(22, 27, 6, 3.500)}</>), ['#ffffff', '#f4e9f0', '#a2417e']],
  spinach: [greens, GREEN],
  methi: [greens, LIME],
  saag: [greens, ['#c9ec86', '#5f9e33', '#25591a']],
  brinjal: [(f) => (<><path d="M38 14c14 6 18 20 12 32-6 11-21 15-31 8-9-7-9-19 0-27 6-5 11-6 19-13Z" fill={f} /><path d="M34 20c1-7 6-10 11-9 4 1 6 5 5 9-5-1-10-1-16 0Z" fill={LEAF} />{stem('M45 11c1-3 3-5 6-6')}{shine(24, 34, 7, 3.500, -46)}</>), ['#b68be0', '#5a2a86', '#250b41']],
  okra: [long(11, <path d="M29 12v42M35 12v42" stroke="#000" strokeOpacity="0.18" strokeWidth="1.200" />, 24), GREEN],
  cucumber: [long(17, <path d="M29 12v42M36 12v42" stroke="#eaffc8" strokeOpacity="0.4" strokeWidth="1.500" strokeDasharray="4 4" />), GREEN],
  karela: [long(17, <>{[14, 21, 28, 35, 42, 49].map((y) => <path key={y} d={`M25 ${y}l4 3 3-3 4 3 3-3`} stroke="#0f4a1c" strokeOpacity="0.45" strokeWidth="1.700" fill="none" />)}</>), LIME],
  lauki: [(f) => (<g transform="rotate(30 32 34)"><path d="M28 10c1-3 7-3 8 0 0 10 1 15 5 21 6 9 4 27-9 27S17 40 23 31c4-6 5-11 5-21Z" fill={f} />{shine(26, 42, 3, 9, 8)}{stem('M32 9V4')}</g>), ['#e4f7bd', '#9ccb67', '#4d7d2b']],
  capsicum: [(f) => (<><path d="M20 19c-10 2-13 12-10 24 2 10 8 15 14 13 3 3 13 3 16 0 6 2 12-3 14-13 3-12 0-22-10-24-5-1-8 1-12 2-4-1-7-3-12-2Z" fill={f} /><path d="M24 24c-4 8-4 22 0 31M40 24c4 8 4 22 0 31" stroke="#000" strokeOpacity="0.16" strokeWidth="2" fill="none" />{stem('M32 21c-1-6 1-10 5-13')}{shine(18, 30, 6, 3.500, -60)}</>), GREEN],
  lemon: [(f) => (<g transform="rotate(-24 32 34)"><path d="M7 34c4-1 6-3 8-7 4-7 10-10 17-10s13 3 17 10c2 4 4 6 8 7-4 1-6 3-8 7-4 7-10 10-17 10s-13-3-17-10c-2-4-4-6-8-7Z" fill={f} />{shine(24, 27)}</g>), ['#fffbb8', '#ffd92e', '#b98a00']],
  arvi: [lumps([[25, 38, 14, 16], [43, 34, 12, 14]]), BROWN],
  apple: [(f) => (<><path d="M32 20c6-5 21-4 22 12 1 14-9 26-16 26-3 0-4-1-6-1s-3 1-6 1c-7 0-17-12-16-26 1-16 16-17 22-12Z" fill={f} />{stem()}{leaf(33, 13, -8, 0.95)}{shine(19, 30, 7, 4, -58)}</>), RED],
  banana: [(f) => (<><path d="M10 17c4 22 20 34 45 29 3-1 3 4 1 6C30 64 7 46 5 20c0-4 4-6 5-3Z" fill={f} /><path d="M17 12c3 20 18 30 40 25 3 0 3 4 1 6-24 8-45-5-46-29 0-4 4-5 5-2Z" fill={f} stroke="#a76f00" strokeOpacity="0.35" /><path d="M10 15l3-6 4 1 1 5ZM55 38l5-1 1 4-4 2Z" fill="#6b4a16" /><path d="M21 22c5 10 13 16 24 17" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" opacity="0.6" fill="none" /></>), ['#fff3a3', '#ffcf2b', '#c07c00']],
  guava: [round(20, 22, 36, <>{stem('M32 15v-5')}{leaf(32, 12, -10, 0.95)}<circle cx="32" cy="57" r="2.400" fill="#4b6b1f" /></>), ['#f2ffb8', '#b4d655', '#5f8a22']],
  kinnow: [citrus, ORANGE],
  fruiter: [citrus, ['#ffc27a', '#ff7a14', '#a63c00']],
  musambi: [citrus, ['#faffb0', '#c6d83a', '#6f8a12']],
  malta: [citrus, ['#ffb27a', '#f4581b', '#8f2400']],
  grapefruit: [citrus, ['#ffe39c', '#ffb13d', '#e2602d']],
  grapes: [cluster, ['#eaffb4', '#a6d64d', '#4f8f1e']],
  pomegranate: [(f) => (<><circle cx="32" cy="38" r="20" fill={f} /><path d="M25 20l-2-11 6 5 3-7 3 7 6-5-2 11Z" fill="#a3182c" />{shine(23, 30)}</>), ['#ff9aa0', '#cf2038', '#6c0a1d']],
  papaya: [(f) => (<g transform="rotate(26 32 34)"><path d="M32 6c14 6 18 20 16 32-2 12-8 20-16 20s-14-8-16-20C14 26 18 12 32 6Z" fill={f} /><path d="M32 18c6 4 8 12 7 19-1 7-3 11-7 11s-6-4-7-11c-1-7 1-15 7-19Z" fill="#ffd9a0" />{[[31, 28], [34, 33], [30, 36], [33, 41]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="2" fill="#2a1a10" />)}</g>), ['#ffd98a', '#ff9a2e', '#b85a08']],
  chikoo: [round(19, 21, 36, stem('M32 16v-5')), BROWN],
  melon: [round(23, 21, 36, <path d="M32 15c-13 10-13 32 0 42M32 15c13 10 13 32 0 42M32 15v42M10 32c14 5 30 5 44 0M12 44c13 4 27 4 40 0" stroke="#fff8dc" strokeOpacity="0.65" strokeWidth="1.500" fill="none" />), ['#fff0b0', '#e5c052', '#93741a']],
  pear: [(f) => (<><path d="M32 13c7 0 9 6 10 13 1 6 9 10 9 19 0 8-8 13-19 13s-19-5-19-13c0-9 8-13 9-19 1-7 3-13 10-13Z" fill={f} />{stem('M32 14c0-4 1-6 3-9')}{leaf(33, 10, 0, 0.8)}{shine(23, 40, 4, 8, 20)}</>), ['#fbffb4', '#cddc4a', '#7c8f18']],
  dates: [(f) => (<>{[[20, 30, -28], [40, 27, 18], [31, 45, -4]].map(([x, y, r]) => <g key={x} transform={`rotate(${r} ${x} ${y})`}><ellipse cx={x} cy={y} rx="9" ry="14" fill={f} /><ellipse cx={x! - 3} cy={y! - 4} rx="2" ry="5" fill="#fff" opacity="0.5" /></g>)}</>), ['#c98a55', '#7a3d18', '#371604']],
  'sweet-potato': [(f) => (<g transform="rotate(-24 32 34)"><path d="M4 34c8-4 12-15 28-15s20 11 28 15c-8 4-12 15-28 15S12 38 4 34Z" fill={f} />{shine(24, 27, 9, 3, -10)}<path d="M24 41h7M38 36h6M30 31h4" stroke="#000" strokeOpacity="0.2" strokeWidth="1.500" strokeLinecap="round" /></g>), ['#f5a68f', '#b84a3c', '#64180f']],
  coconut: [round(22, 21, 36, <>{[[28, 30], [37, 30], [32.500, 38]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.700" fill="#2b1505" />)}<path d="M14 44c8 6 28 6 36 0M12 36c4 3 7 4 11 5M52 36c-4 3-7 4-11 5" stroke="#2b1505" strokeOpacity="0.35" strokeWidth="1.500" fill="none" /></>), ['#d09a68', '#7c4a22', '#38200b']],
  flour: [heap(0.9), ['#ffffff', '#f7edda', '#d8c39c']],
  sugar: [heap(1.500), ['#ffffff', '#f4f8fb', '#c4d5de']],
  rice: [heap(2.200), ['#ffffff', '#f6efdc', '#cdbd92']],
  'daal-chana': [heap(2.300), ['#ffe58a', '#f2b632', '#b0730c']],
  'daal-masoor': [heap(2.100), ['#ffb08a', '#ef6a3a', '#ab3511']],
  'daal-mash': [heap(2.100), ['#fffdf0', '#ece2c4', '#a89a70']],
  'daal-moong': [heap(2.100), ['#d9efa0', '#8fb544', '#4a6b1c']],
  'chana-black': [heap(2.700), ['#b98256', '#6d3d1c', '#331704']],
  'chana-white': [heap(2.900), ['#fff6da', '#ebcf97', '#a98144']],
  besan: [heap(0.9), ['#fff6bd', '#f7d65a', '#c79a1c']],
  oil: [bottle('#0b7a5b', <path d="M18 36h28v13H18Z" fill="#fffaf0" opacity="0.9" />), ['#fff2a0', '#ffc72b', '#c98500']],
  milk: [bottle('#2f86c9', <path d="M18 37h28v11H18Z" fill="#2f86c9" opacity="0.85" />), ['#ffffff', '#f3f7fa', '#c3d3dd']],
  tea: [pack(<><circle cx="33" cy="38" r="11" fill="#fff6df" />{leaf(26, 42, -30, 0.8, DARK_LEAF)}</>), ['#5fd0a0', '#0d6b4e', '#04372a']],
  biscuits: [pack(<><circle cx="33" cy="38" r="12" fill="#d99a4a" /><circle cx="33" cy="38" r="9" fill="#f0bd74" />{[[30, 35], [36, 35], [33, 41]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.300" fill="#7a4a16" />)}</>), ['#ff9d7a', '#d9402a', '#7d160a']],
  soap: [(f) => (<><rect x="9" y="24" width="46" height="28" rx="11" fill={f} /><rect x="17" y="31" width="30" height="14" rx="6" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2" />{[[17, 15, 5], [29, 11, 3.500], [40, 16, 4.500]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity="0.55" />)}</>), ['#d4fff0', '#6fdcb8', '#1f8a6b']],
}
const PLAIN: [Draw, C] = [pack(<path d="M22 32h22M22 40h22M22 48h13" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />), ['#bfe9d8', '#3f9d80', '#14513f']]

/** `id` is a catalogue item. Anything typed in by hand gets a plain packet. */
export const Produce = memo(function Produce({ id, size = 64 }: { id: string | null; size?: number }) {
  const g = useId()
  const [draw, c] = (id && ART[id]) || PLAIN
  return (
    <svg className="produce" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={g} cx="0.34" cy="0.26" r="0.92">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="0.46" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="60" rx="19" ry="2.600" fill="#000" opacity="0.26" />
      {draw(`url(#${g})`, c)}
    </svg>
  )
})
/** The colour an item glows with behind its drawing. */
export const glowOf = (id: string | null): string => ((id && ART[id]) || PLAIN)[1][1]
