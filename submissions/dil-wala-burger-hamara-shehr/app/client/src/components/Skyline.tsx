/**
 * An original Lahore skyline drawn as code (about 3 KB compressed): Badshahi-style domes, Minar-e-Pakistan
 * and ordinary neighbourhood houses in front, because the houses are what this project is about.
 */
const windows = (x: number, y: number, cols: number, rows: number, lit: number[], w = 9, h = 13, gx = 9, gy = 12) =>
  Array.from({ length: cols * rows }, (_, i) => (
    <rect key={i} x={x + (i % cols) * (w + gx)} y={y + Math.floor(i / cols) * (h + gy)} width={w} height={h} rx="1.500" fill={lit.includes(i) ? '#C5A059' : '#FFFFFF'} opacity={lit.includes(i) ? 0.95 : 0.34} />
  ));
/** An onion dome. `x` is the centre and `y` the base line. */
const Dome = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path d={`M${x - r * 0.86} ${y}c${-r * 0.42} ${-r * 0.7} ${-r * 0.1} ${-r * 1.25} ${r * 0.5} ${-r * 1.55} ${r * 0.24} ${-r * 0.14} ${r * 0.34} ${-r * 0.3} ${r * 0.36} ${-r * 0.62} ${r * 0.02} ${r * 0.32} ${r * 0.12} ${r * 0.48} ${r * 0.36} ${r * 0.62} ${r * 0.6} ${r * 0.3} ${r * 0.92} ${r * 0.85} ${r * 0.5} ${r * 1.55}z`} fill={fill} />
);
const Minaret = ({ x, y, h, fill, k = 1 }: { x: number; y: number; h: number; fill: string; k?: number }) => (
  <g fill={fill}>
    <path d={`M${x - 8 * k} ${y}l${2 * k} ${-h}h${12 * k}l${2 * k} ${h}z`} />
    <rect x={x - 11 * k} y={y - h * 0.62} width={22 * k} height={4 * k} rx="1" />
    <rect x={x - 11 * k} y={y - h - 2} width={22 * k} height={5 * k} rx="1" />
    <rect x={x - 6 * k} y={y - h - 15 * k} width={12 * k} height={14 * k} />
    <Dome x={x} y={y - h - 14 * k} r={8 * k} fill={fill} />
  </g>
);
const Tree = ({ x, y, k = 1, fill }: { x: number; y: number; k?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect x="-2.500" y="-24" width="5" height="26" fill="#0F5138" />
    <ellipse cy="-42" rx="20" ry="25" fill={fill} />
  </g>
);
const Tank = ({ x, y }: { x: number; y: number }) => (
  <g fill="#0F5138"><rect x={x} y={y - 15} width="18" height="13" rx="3" /><path d={`M${x + 2} ${y - 3}v4M${x + 16} ${y - 3}v4`} stroke="#0F5138" strokeWidth="2" /></g>
);
const Lamp = ({ x }: { x: number }) => (
  <g><path d={`M${x} 470v-74c0-9 6-13 18-13`} stroke="#0F5138" strokeWidth="3" fill="none" /><rect x={x + 14} y="380" width="16" height="4" rx="2" fill="#C5A059" /></g>
);

const FAR = '#E2EAE4';
const MID = '#C9DACF';
const NEAR = '#9FC0AE';
const TOWER = '#5E9A7C';

export function Skyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <path d="M0 500V300h70v-46h54v28h66v-74h44v52h72v-88h50v64h88v-40h62v66h96v-88h40v-20h26v20h38v100h80v-60h70v30h90v-92h52v66h84v-36h60v58h92v-104h46v74h96v-44h60v62h118v232z" fill={FAR} />
      {/* Mosque */}
      <g>
        {[150, 262, 598, 710].map((x, i) => <Minaret key={x} x={x} y={470} h={i % 3 ? 168 : 216} fill={MID} k={i % 3 ? 0.9 : 1.15} />)}
        <rect x="150" y="352" width="560" height="120" fill={MID} />
        <rect x="336" y="318" width="188" height="150" fill="#BFD3C6" />
        <Dome x={430} y={320} r={60} fill="#BFD3C6" />
        <Dome x={300} y={354} r={40} fill={MID} />
        <Dome x={560} y={354} r={40} fill={MID} />
        <path d="M390 470v-72c0-26 18-42 40-54 22 12 40 28 40 54v72z" fill="#EEF3EF" />
        {[182, 222, 262, 546, 586, 626].map((x) => <path key={x} d={`M${x} 470v-44c0-14 8-22 16-28 8 6 16 14 16 28v44z`} fill="#DCE7E0" />)}
      </g>
      {/* Minar-e-Pakistan */}
      <g fill={TOWER}>
        <path d="M1112 470l22-26h112l22 26z" /><path d="M1132 446l14-22h88l14 22z" opacity=".9" />
        <path d="M1144 426c14-6 24-26 28-52h36c4 26 14 46 28 52z" />
        <path d="M1172 378c4-60 7-150 9-226h18c2 76 5 166 9 226z" />
        {[330, 282, 234, 190].map((y) => <rect key={y} x="1170" y={y} width="40" height="4" rx="1" fill="#3F8262" />)}
        <path d="M1168 152h44l-6 12h-32z" /><rect x="1178" y="132" width="24" height="20" /><Dome x={1190} y={133} r={14} fill={TOWER} />
        <path d="M1190 104V84" stroke={TOWER} strokeWidth="3" />
      </g>
      {/* The neighbourhood */}
      <g>
        <rect x="-10" y="372" width="120" height="110" fill={NEAR} />{windows(12, 390, 5, 3, [2, 8])}<Tank x={24} y={372} />
        <rect x="110" y="404" width="96" height="80" fill="#B7CFC1" />{windows(126, 420, 4, 2, [5])}
        <rect x="720" y="366" width="116" height="116" fill={NEAR} />{windows(740, 386, 4, 3, [1, 6, 11], 11, 15, 11, 13)}<Tank x={790} y={366} />
        <rect x="836" y="398" width="104" height="86" fill="#B7CFC1" />{windows(852, 414, 4, 2, [3], 10, 14, 11, 13)}<path d="M836 398h104v-6H836z" fill="#8FB3A0" />
        <rect x="940" y="352" width="90" height="130" fill="#8FB5A1" />{windows(956, 372, 3, 4, [0, 7], 11, 15, 12, 11)}<Tank x={952} y={352} />
        <rect x="1330" y="378" width="112" height="106" fill={NEAR} />{windows(1348, 396, 4, 3, [2, 5, 9], 11, 13, 11, 12)}<Tank x={1400} y={378} />
        <rect x="1442" y="346" width="96" height="138" fill="#8FB5A1" />{windows(1460, 366, 3, 4, [1, 10], 12, 15, 13, 13)}
        <rect x="1538" y="402" width="80" height="82" fill="#B7CFC1" />{windows(1552, 418, 3, 2, [4])}
      </g>
      {[[232, 0.9], [330, 0.75], [520, 0.8], [660, 1.05], [1064, 1.1], [1096, 0.8], [1292, 1], [1318, 0.75]].map(([x, k], i) => <Tree key={x} x={x} y={472} k={k} fill={i % 2 ? '#2F7F5D' : '#3F8C6B'} />)}
      <rect y="468" width="1600" height="32" fill="#176B4A" />
      <path d="M0 485h1600" stroke="#C5A059" strokeWidth="2.500" strokeDasharray="34 26" opacity=".85" />
      {[300, 690, 1040, 1300].map((x) => <Lamp key={x} x={x} />)}
    </svg>
  );
}
