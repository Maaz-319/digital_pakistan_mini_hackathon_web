import type { ReactNode } from "react";

/** Digits read left to right, also inside an Urdu sentence. */
export function figure(chunks: ReactNode) {
  return (
    <bdi dir="ltr" className="figures">
      {chunks}
    </bdi>
  );
}
