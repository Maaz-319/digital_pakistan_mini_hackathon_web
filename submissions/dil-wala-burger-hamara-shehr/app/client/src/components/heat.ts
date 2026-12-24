/**
 * Complaint density as a Leaflet layer. Every report adds one soft bump of height 1 at its saved
 * coordinates, so the value at any place is "how many reports sit close together here" and the
 * legend can use plain counts. Nothing is normalised to the busiest spot: a quiet city stays pale.
 * Contour lines mark each step of the legend, as on a relief map. The layer is multiplied into the
 * street map (see .leaflet-heat-pane), so roads and place names can be read through it.
 */
import L from 'leaflet';

/** Density where each colour is reached, and the colour itself (red, green, blue, opacity). */
const STOPS: [number, [number, number, number, number]][] = [
  [0.1, [244, 230, 196, 0]],
  [0.55, [241, 219, 166, 0.82]],
  [1.4, [228, 184, 108, 0.9]],
  [2.6, [207, 132, 66, 0.9]],
  [4.2, [172, 74, 48, 0.88]],
  [6, [112, 34, 34, 0.86]],
];
export const HEAT_LEGEND = [
  { color: '#F1DBA6', label: '1 report' },
  { color: '#E4B86C', label: '2 close together' },
  { color: '#CF8442', label: '3 close together' },
  { color: '#AC4A30', label: '4 to 5' },
  { color: '#702222', label: '6 or more' },
];
/** Contours are drawn where the colour changes. The outermost one is faint, because it surrounds single reports. */
const LINES: [number, number][] = [[0.55, 0.28], [1.4, 0.5], [2.6, 0.6], [4.2, 0.7], [6, 0.8]];
/** Reach of one report on screen, in pixels. It grows a little when zoomed in, where streets are further apart. */
export const reachPx = (zoom: number) => Math.min(62, Math.max(18, 18 + (zoom - 9) * 6.4));

const MAX = STOPS.at(-1)![0];
const LUT = (() => {
  const out = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const v = (i / 255) * MAX;
    const n = STOPS.findIndex(([at]) => at >= v);
    const hi = STOPS[n < 0 ? STOPS.length - 1 : n];
    const lo = STOPS[Math.max(0, (n < 0 ? STOPS.length : n) - 1)];
    const k = hi === lo || hi[0] === lo[0] ? 1 : Math.min(1, Math.max(0, (v - lo[0]) / (hi[0] - lo[0])));
    for (let c = 0; c < 4; c++) out[i * 4 + c] = (lo[1][c] + (hi[1][c] - lo[1][c]) * k) * (c === 3 ? 255 : 1);
    if (v < STOPS[0][0]) out[i * 4 + 3] = 0;
  }
  return out;
})();
const CELL = 4;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `w` is how much the report counts. It is 1 unless the map is weighed by urgency. */
export type HeatPoint = { lat: number; lng: number; w?: number };

export class HeatLayer extends L.Layer {
  private canvas = L.DomUtil.create('canvas', 'heat');
  private small = document.createElement('canvas');
  private points: HeatPoint[] = [];
  private grid = new Float32Array(0);
  private cols = 0;
  private lines = 0;
  private pad = L.point(0, 0);
  private raf = 0;

  onAdd(map: L.Map) {
    if (!map.getPane('heat')) map.createPane('heat').style.zIndex = '350';
    map.getPane('heat')!.append(this.canvas);
    map.on('moveend resize', this.redraw, this).on('zoomstart', this.dim, this);
    this.redraw();
    return this;
  }
  onRemove(map: L.Map) {
    cancelAnimationFrame(this.raf);
    map.off('moveend resize', this.redraw, this).off('zoomstart', this.dim, this);
    this.canvas.remove();
    return this;
  }
  setPoints(points: HeatPoint[]) {
    this.points = points;
    if (this._map) this.render(true);
  }
  private dim() {
    this.canvas.style.opacity = '0';
  }
  private redraw() {
    this.render(false);
    this.canvas.style.opacity = '1';
  }

  private density() {
    const map = this._map;
    // Width of the bump. Two reports half a reach apart still count as close together.
    const sigma = reachPx(map.getZoom()) / 2 / CELL;
    const far = Math.ceil(sigma * 2.7);
    const out = new Float32Array(this.cols * this.lines);
    const bounds = map.containerPointToLayerPoint(this.pad.multiplyBy(-1));
    for (const p of this.points) {
      const at = map.latLngToLayerPoint([p.lat, p.lng]).subtract(bounds);
      const cx = at.x / CELL;
      const cy = at.y / CELL;
      if (cx < -far || cy < -far || cx > this.cols + far || cy > this.lines + far) continue;
      const w = p.w ?? 1;
      for (let y = Math.max(0, Math.floor(cy - far)); y < Math.min(this.lines, cy + far); y++)
        for (let x = Math.max(0, Math.floor(cx - far)); x < Math.min(this.cols, cx + far); x++)
          out[y * this.cols + x] += w * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sigma * sigma));
    }
    return out;
  }
  private render(smooth: boolean) {
    const map = this._map;
    const size = map.getSize();
    cancelAnimationFrame(this.raf);
    if (!size.x || !size.y) return;
    this.pad = size.divideBy(4).floor();
    const full = size.add(this.pad.multiplyBy(2));
    const cols = Math.ceil(full.x / CELL);
    const lines = Math.ceil(full.y / CELL);
    const same = cols === this.cols && lines === this.lines;
    this.cols = cols;
    this.lines = lines;
    L.DomUtil.setPosition(this.canvas, map.containerPointToLayerPoint(this.pad.multiplyBy(-1)));
    Object.assign(this.canvas.style, { width: `${cols * CELL}px`, height: `${lines * CELL}px` });
    const to = this.density();
    const from = this.grid;
    this.grid = to;
    if (!smooth || !same || still()) return this.paint(to);
    // A changed filter melts from the old picture into the new one.
    const t0 = performance.now();
    const mix = new Float32Array(to.length);
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 380);
      const e = 1 - (1 - k) ** 3;
      for (let i = 0; i < to.length; i++) mix[i] = from[i] + (to[i] - from[i]) * e;
      this.paint(mix);
      if (k < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  private paint(g: Float32Array) {
    const { canvas, small, cols, lines } = this;
    if (canvas.width !== cols * CELL || canvas.height !== lines * CELL) {
      canvas.width = cols * CELL;
      canvas.height = lines * CELL;
      small.width = cols;
      small.height = lines;
    }
    const sc = small.getContext('2d')!;
    const img = sc.createImageData(cols, lines);
    for (let i = 0; i < g.length; i++) {
      const n = Math.min(255, Math.round((g[i] / MAX) * 255)) * 4;
      if (LUT[n + 3]) img.data.set(LUT.subarray(n, n + 4), i * 4);
    }
    sc.putImageData(img, 0, 0);
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 1;
    for (const [level, alpha] of LINES) {
      ctx.strokeStyle = `rgb(92 40 24 / ${alpha})`;
      ctx.beginPath();
      this.contour(ctx, g, level);
      ctx.stroke();
    }
  }
  /** Marching squares: for every cell, joins the points where the density crosses `level` on its edges. */
  private contour(ctx: CanvasRenderingContext2D, g: Float32Array, level: number) {
    const { cols, lines } = this;
    for (let y = 0; y < lines - 1; y++)
      for (let x = 0; x < cols - 1; x++) {
        const i = y * cols + x;
        const a = g[i], b = g[i + 1], c = g[i + cols + 1], d = g[i + cols];
        const kind = Number(a > level) | (Number(b > level) << 1) | (Number(c > level) << 2) | (Number(d > level) << 3);
        if (kind === 0 || kind === 15) continue;
        const X = (x + 0.5) * CELL;
        const Y = (y + 0.5) * CELL;
        const cut = (p: number, q: number) => ((level - p) / (q - p)) * CELL;
        const top = () => [X + cut(a, b), Y];
        const right = () => [X + CELL, Y + cut(b, c)];
        const bottom = () => [X + cut(d, c), Y + CELL];
        const left = () => [X, Y + cut(a, d)];
        const line = ([x1, y1]: number[], [x2, y2]: number[]) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); };
        switch (kind) {
          case 1: case 14: line(left(), top()); break;
          case 2: case 13: line(top(), right()); break;
          case 3: case 12: line(left(), right()); break;
          case 4: case 11: line(right(), bottom()); break;
          case 6: case 9: line(top(), bottom()); break;
          case 7: case 8: line(left(), bottom()); break;
          case 5: line(left(), top()); line(right(), bottom()); break;
          case 10: line(top(), right()); line(left(), bottom()); break;
        }
      }
  }
}
