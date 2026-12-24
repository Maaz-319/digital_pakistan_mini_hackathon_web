"use client";
import { useEffect, useRef, type MutableRefObject } from "react";

/**
 * Real WebGL loop ring: four glossy arcs. `progress.current` (0..4) says how many are locked in.
 * Unlocked arcs hang apart in space; locked arcs snap together and turn lime.
 * Static (assembled) when the visitor prefers reduced motion. Canvas is decorative; text carries the meaning.
 */
export function Ring3D({ progress, className, interactive = true, tone = "lime", sharp = false, zoom = 1 }: { progress: MutableRefObject<number>; className?: string; interactive?: boolean; tone?: "lime" | "mark"; sharp?: boolean; zoom?: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let stop = false; let cleanup = () => {};
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (stop) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(sharp ? Math.min(devicePixelRatio, 3) : Math.min(devicePixelRatio, 2)); // sharp: exactly one canvas pixel per screen pixel (no resampling blur) on small canvases
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
      el.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
      const scene = new THREE.Scene();
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5;
      const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); cam.position.set(0, 0, 14);
      const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 4, 5); scene.add(key);
      const rim = new THREE.DirectionalLight(tone === "mark" ? 0x9FD84A : 0xC6F36B, 1.4); rim.position.set(-4, -2, -3); scene.add(rim);

      const R = 2.1, TUBE = 0.46, GAP = 11;
      class Arc extends THREE.Curve<import("three").Vector3> {
        a0: number; a1: number;
        constructor(a0: number, a1: number) { super(); this.a0 = a0; this.a1 = a1; }
        getPoint(t: number, target = new THREE.Vector3()) { const a = THREE.MathUtils.degToRad(this.a0 + (this.a1 - this.a0) * t); return target.set(R * Math.sin(a), R * Math.cos(a), 0); }
      }
      const lime = new THREE.MeshPhysicalMaterial({ color: 0xC6F36B, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, emissive: 0x6fa021, emissiveIntensity: 0.18 });
      const dim = new THREE.MeshPhysicalMaterial({ color: 0x14604b, roughness: 0.35, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.2 });
      const group = new THREE.Group(); scene.add(group);
      const arcs = [0, 1, 2, 3].map((i) => {
        const a0 = i * 90 + GAP, a1 = (i + 1) * 90 - GAP;
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.TubeGeometry(new Arc(a0, a1), 56, TUBE, 28, false), dim.clone());
        const capG = new THREE.SphereGeometry(TUBE, 28, 20);
        const c1 = new THREE.Mesh(capG, body.material), c2 = new THREE.Mesh(capG, body.material);
        const p = new Arc(a0, a1); c1.position.copy(p.getPoint(0)); c2.position.copy(p.getPoint(1));
        g.add(body, c1, c2); group.add(g);
        const mid = THREE.MathUtils.degToRad((a0 + a1) / 2);
        return { g, mats: [body.material as import("three").MeshPhysicalMaterial], dir: new THREE.Vector3(Math.sin(mid), Math.cos(mid), 0), fill: reduce ? (i < progress.current ? 1 : 0) : 0, i, spin: (i % 2 ? 1 : -1) * (0.6 + i * 0.15) };
      });
      const limeC = new THREE.Color(tone === "mark" ? 0x0A2820 : 0xC6F36B), dimC = new THREE.Color(0x14604b);
      const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.z = Math.max(14, 8.4 / (0.573 * (w / h))) / zoom; };
      size(); const ro = new ResizeObserver(size); ro.observe(el);
      let px = 0, py = 0, tx = 0, ty = 0;
      const mv = (e: PointerEvent) => { if (!interactive || e.pointerType !== "mouse") return; const b = el.getBoundingClientRect(); tx = ((e.clientX - b.left) / b.width - 0.5) * 2; ty = ((e.clientY - b.top) / b.height - 0.5) * 2; };
      addEventListener("pointermove", mv);
      let visible = true; const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(el);
      const clock = new THREE.Clock(); let raf = 0;
      const tick = () => {
        raf = requestAnimationFrame(tick); if (!visible) return;
        const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
        px += (tx - px) * 0.06; py += (ty - py) * 0.06;
        const p = progress.current;
        arcs.forEach((a) => {
          const target = Math.max(0, Math.min(1, p - a.i));
          a.fill += (target - a.fill) * (reduce ? 1 : Math.min(1, dt * 3.2));
          const f = a.fill, e = f * f * (3 - 2 * f), open = 1 - e;
          a.g.position.copy(a.dir).multiplyScalar(open * 1.5); a.g.position.z = -open * 2.2;
          a.g.rotation.set(open * 0.9 * a.spin + (reduce ? 0 : Math.sin(t * 0.8 + a.i) * 0.06 * open), open * 0.6 * a.spin, open * 0.5 * a.spin);
          const m = a.mats[0]; m.color.lerpColors(dimC, limeC, e);
          m.emissive.setHex(tone === "mark" ? 0x0f5a44 : 0x6fa021); m.emissiveIntensity = (tone === "mark" ? 0.55 : 0.18) * e;
        });
        const done = Math.max(0, Math.min(1, p - 3));
        group.rotation.y = px * 0.45 + (reduce ? 0 : Math.sin(t * 0.5) * 0.12);
        group.rotation.x = -py * 0.3 + (reduce ? 0 : Math.cos(t * 0.4) * 0.06);
        group.rotation.z = (reduce ? 0 : t * 0.05) + done * 0.0;
        const s = 1 + done * 0.04; group.scale.setScalar(s);
        renderer.render(scene, cam);
      };
      tick();
      cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", mv); renderer.dispose(); pm.dispose(); renderer.domElement.remove(); };
    })();
    return () => { stop = true; cleanup(); };
  }, [progress, interactive, tone, sharp, zoom]);
  return <div ref={host} className={className} />;
}
