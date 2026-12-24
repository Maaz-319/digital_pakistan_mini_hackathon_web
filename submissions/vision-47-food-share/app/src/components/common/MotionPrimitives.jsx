import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
} from "framer-motion";
import { Utensils } from "lucide-react";

export function Magnetic({ children, className = "", type = "button", ...props }) {
  const x = useSpring(useMotionValue(0));
  const y = useSpring(useMotionValue(0));

  return (
    <motion.button
      className={`rounded-full px-7 py-4 font-semibold transition-colors ${className}`}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - rect.left - rect.width / 2) * 0.22);
        y.set((event.clientY - rect.top - rect.height / 2) * 0.3);
      }}
      style={{ x, y }}
      type={type}
      whileTap={{ scale: 0.96 }}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function Photo({ src, alt, className = "" }) {
  return (
    <div
      className={`grid place-items-center overflow-hidden bg-gradient-to-br from-butter via-peach to-tomato ${className}`}
    >
      <Utensils
        aria-hidden="true"
        className="col-start-1 row-start-1 h-10 w-10 text-ink/40"
      />
      {src ? (
        <img
          alt={alt}
          className="relative col-start-1 row-start-1 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          src={src}
        />
      ) : null}
    </div>
  );
}

export function Count({ to }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!seen) return undefined;
    const controls = animate(0, to, {
      duration: 1.8,
      onUpdate: (latest) => setValue(Math.round(latest)),
    });
    return () => controls.stop();
  }, [seen, to]);

  return <span ref={ref}>{value.toLocaleString()}</span>;
}

export function Burst({ trigger }) {
  if (!trigger) return null;
  const colors = ["#F0462D", "#FFE17A", "#C6F432", "#FFC3A0", "#1C1A19"];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      key={trigger}
    >
      {Array.from({ length: 48 }, (_, index) => {
        const angle = index * 2.4;
        const distance = 90 + ((index * 37) % 240);
        return (
          <motion.span
            animate={{
              x: Math.cos(angle) * distance,
              y: [0, Math.sin(angle) * distance - 120, Math.sin(angle) * distance + 280],
              rotate: index * 70,
              opacity: [1, 1, 0],
            }}
            className="absolute left-1/2 top-1/2 h-4 w-3 rounded-sm"
            initial={{ x: 0, y: 0, opacity: 1 }}
            key={index}
            style={{ background: colors[index % colors.length] }}
            transition={{ duration: 1.4 }}
          />
        );
      })}
    </div>
  );
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[60] h-1.5 origin-left bg-tomato"
      style={{ scaleX: scrollYProgress }}
    />
  );
}
