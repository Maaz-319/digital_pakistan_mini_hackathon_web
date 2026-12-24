// Circular shares use integer degrees. Trigonometry is only for drawing.
export function total(angles, selected) {
  return [...new Set(selected)].reduce((sum, index) => sum + angles[index], 0);
}

const green = '#075f4d';
const cream = '#fff7df';
const degrees = Math.PI / 180;
export const point = (radius, a) => [
  +(radius * Math.sin(a * degrees)).toFixed(4),
  +(-radius * Math.cos(a * degrees)).toFixed(4),
];

export function wedge(r, a, b) {
  if (b === a) return '';
  if (b - a === 360) return `M0,-${r} A${r},${r} 0 1 1 0,${r} A${r},${r} 0 1 1 0,-${r} Z`;
  return `M0,0 L${point(r,a)} A${r},${r} 0 ${b-a>180 ? 1 : 0} 1 ${point(r,b)} Z`;
}

function sectors(angles, draw) {
  let start = 0;
  return angles.map((d, i) => {
    const path = draw(start, start+d, i);
    start += d;
    return path;
  }).join('');
}

function svg(name, w, h, label, content, interactive=false) {
  const role = interactive ? 'group' : 'img';
  const attr = label ? `role="${role}" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="ms-${name}" viewBox="0 0 ${w} ${h}" ${attr} xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
}

function check(x, y, radius=16) {
  return `<g transform="translate(${x} ${y}) scale(${radius/16})" pointer-events="none">
    <circle r="16" fill="#fffdf3"/>
    <path d="M-7 0l5 5 10-11" fill="none" stroke="${green}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function button(i, isOn, label, body) {
  return `<g role="button" tabindex="0" data-piece="${i}" aria-pressed="${isOn}" aria-label="${label}" style="cursor:pointer;touch-action:manipulation">${body}</g>`;
}

// Reuse a deterministic pattern of blisters and darker tawa marks for every cut.
function toast() {
  let seed = 963;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let marks = '';
  for (let i=0; i<192; i++) {
    const [x,y] = point(Math.sqrt(random())*151,random()*360);
    const r = i<23 ? 8+random()*10 : i<69 ? 3+random()*6 : 0.9+random()*2.4;
    const sy = 0.52+random()*0.52;
    const tilt = Math.round(random()*180);
    const opacity = (0.28+random()*0.71).toFixed(2);
    marks += `<ellipse transform="translate(${x} ${y}) rotate(${tilt})" rx="${r.toFixed(2)}" ry="${(r*sy).toFixed(2)}" opacity="${opacity}" fill="${i<69?'url(#ms-toast)':i%3?'#a4521d':'#fff1ba'}"/>`;
  }
  return marks;
}

const plate = `<defs>
  <radialGradient id="ms-bread" cx=".47" cy=".44" r=".57">
    <stop stop-color="#ffe4a1"/><stop offset=".57" stop-color="#f8cc79"/>
    <stop offset=".82" stop-color="#f1b35a"/><stop offset=".92" stop-color="#d5863b"/>
    <stop offset=".96" stop-color="#eda64e"/><stop offset="1" stop-color="#a45524"/>
  </radialGradient>
  <radialGradient id="ms-toast" cx=".45" cy=".44" r=".57">
    <stop stop-color="#70300f"/><stop offset=".34" stop-color="#a24718"/>
    <stop offset=".65" stop-color="#c26a26" stop-opacity=".87"/>
    <stop offset=".85" stop-color="#e58932" stop-opacity=".32"/>
    <stop offset="1" stop-color="#fff0a2" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="ms-plate">
    <stop offset=".74" stop-color="#f5e9ce"/><stop offset=".86" stop-color="#ffecc8"/>
    <stop offset=".92" stop-color="#fffcef"/><stop offset="1" stop-color="#efe6cb"/>
  </radialGradient>
</defs>
<g aria-hidden="true">
  <circle cy="7" r="211" fill="#553819" opacity=".15"/>
  <circle r="209" fill="url(#ms-plate)" stroke="#fffefa" stroke-width="5"/>
  <circle r="204" fill="none" stroke="#147a64" stroke-width="3"/>
  <circle r="183" fill="none" stroke="#217660" stroke-width="2"/>
  ${Array.from({length:48},(_,i)=>`<g transform="rotate(${7.5*i}) translate(0 -194)"><path d="M-7 0Q0 -10 7 0Q0 10 -7 0" fill="${i%2?'#147a64':'#d89030'}"/><circle r="1.8" fill="#ffefcb"/></g>`).join('')}
  <circle r="173" cy="4" fill="#663914" opacity=".24"/>
  <circle r="169" cy="3" fill="#9a4e1f"/>
  <circle r="169" fill="url(#ms-bread)"/>
  <circle r="160" fill="none" stroke="#f3be72" stroke-width="3" stroke-dasharray="10 17 4 6 12 33 5 3" opacity=".74"/>
  ${toast()}
</g>`;

export function roti(angles, selected, lang) {
  const ur = lang !== 'en';
  const slices = sectors(angles, (a,b,i) => {
    const on = selected.includes(i);
    const label = ur ? `ٹکڑا ${i+1}، ${b-a} درجے` : `Piece ${i+1}, ${b-a} degrees`;
    const [x,y] = point(111,(a+b)/2);
    return button(i,on,label,`<path class="face" d="${wedge(169,a,b)}" fill="${on?green:'transparent'}" fill-opacity=".85" stroke="${cream}" stroke-width="3.5" stroke-linejoin="round"/>${on?check(x,y,18):''}`);
  });
  return svg('roti',440,440, lang==='pa'?'روٹی دے ٹکڑے':ur?'روٹی کے ٹکڑے':'Roti pieces',
    `<g transform="translate(220 216)">${plate}${slices}</g>`,true);
}

export function mini(angles) {
  return svg('mini',64,64,'',`<g transform="translate(32 32)">
    ${sectors(angles,(a,b)=>`<path d="${wedge(29,a,b)}" fill="#f5bc63" stroke="#94501d" stroke-width="2"/>`)}
  </g>`);
}

export function fair(equal,lang) {
  const d = equal ? 180 : 140;
  const ur = lang !== 'en';
  const label = lang==='pa'?`${d} تے ${360-d} درجے`:ur ? `${d} اور ${360-d} درجے` : `${d} and ${360-d} degrees`;
  return svg('fair',120,120,label,`<g transform="translate(60 60)">
    <circle r="55" fill="#f6bb62"/>
    <path d="${wedge(55,0,d)}" fill="${green}" stroke="${cream}" stroke-width="2"/>
    <circle r="55" fill="none" stroke="#123e34" stroke-width="2"/>
  </g>`);
}

// Both discs share a radius and start at twelve o'clock. Consolidating the
// selection into one continuous arc removes any dependence on piece positions.
export function compare(degrees,lang) {
  const ur = lang !== 'en';
  const names = lang==='pa'?['تہاڈا حصہ','ادھا']:ur ? ['آپ کا حصہ','آدھا'] : ['Your share','Half'];
  const label = lang==='pa'?`تہاڈا حصہ ${degrees} درجے، ادھا 180 درجے`:ur ? `آپ کا حصہ ${degrees} درجے، آدھا 180 درجے` : `Your share ${degrees} degrees, half 180 degrees`;
  const discs = [degrees,180].map((d,i)=>`<g transform="translate(${i?332:108} 105)">
    <circle r="94" cy="4" fill="#d8c8a8"/>
    <circle r="94" fill="#fff5e0" stroke="#ffffff" stroke-width="5"/>
    <circle r="86" fill="#f8d694"/>
    <path d="${wedge(86,0,d)}" fill="${green}"/>
    <circle r="86" fill="none" stroke="#123e34" stroke-width="2"/>
    <path d="M0 -95V95" stroke="#123e34" stroke-width="4"/>
    <path d="M0 -95V95" stroke="white" stroke-width="2" stroke-dasharray="6 4"/>
    <text y="136" font-size="22" font-weight="700" text-anchor="middle" fill="#123e34">${names[i]}</text>
  </g>`).join('');
  return svg('compare',440,254,label,discs);
}

export function strip(n,selected,lang) {
  const ur = lang !== 'en';
  const rows = n%2 === 0 && n>6 ? 2 : 1;
  const width = 416/(n/rows);
  const height = 184/rows;
  const cells = Array.from({length:n},(_,i)=>{
    const on = selected.includes(i);
    const x = 12 + (i%(n/rows))*width;
    const y = 28 + Math.floor(i/(n/rows))*height;
    const label = ur ? `حصہ ${i+1}، کل ${n}` : `Section ${i+1} of ${n}`;
    return button(i,on,label,`<rect class="face" x="${x}" y="${y}" width="${width}" height="${height}" fill="${on?green:'#ffe1a2'}" stroke="#fffaf0" stroke-width="4"/>
      ${on?check(x+width/2,y+height/2):''}`);
  }).join('');
  return svg('strip',440,240,lang==='pa'?'پٹّی دے برابر حصے':ur?'پٹی کے برابر حصے':'Equal sections of a strip',
    `<rect x="4" y="20" width="432" height="200" rx="12" fill="#fffaf0" stroke="#e6d6b3" stroke-width="2"/>${cells}`,true);
}


