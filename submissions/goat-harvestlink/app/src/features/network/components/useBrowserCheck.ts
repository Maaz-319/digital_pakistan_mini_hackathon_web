"use client";

import { useCallback, useSyncExternalStore } from "react";

/** False on the server, and then what the browser says. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let webGl: boolean | undefined;
function detectWebGl(): boolean {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    // Browsers allow only a few contexts at a time.
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

const never = () => () => {};

/** Whether this device can draw the 3D view. Checked once. */
export function useWebGl(): boolean {
  return useSyncExternalStore(
    never,
    () => (webGl ??= detectWebGl()),
    () => false,
  );
}
