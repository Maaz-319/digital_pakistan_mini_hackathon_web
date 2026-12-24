"use client";
import { useRef } from "react";
import { Ring3D } from "./Ring3D";

/** The glossy 3D loop, fully assembled, for page heroes. Decorative. */
export function HeroRing({ className = "hiw-ring", sharp = false, zoom = 1 }: { className?: string; sharp?: boolean; zoom?: number }) {
  const done = useRef(4);
  return <Ring3D progress={done} interactive={false} sharp={sharp} zoom={zoom} className={className} />;
}
