"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Network } from "../nodes";
import { NetworkList } from "./NetworkList";
import { NetworkPanel } from "./NetworkPanel";
import { useMediaQuery, useWebGl } from "./useBrowserCheck";

// Three.js is large. It is only downloaded when someone looks at the 3D view.
const NetworkScene = dynamic(
  () => import("./NetworkScene").then((module) => module.NetworkScene),
  { ssr: false, loading: () => <Skeleton className="h-[60vh] min-h-96" /> },
);

const views = ["scene", "list"] as const;

/** Phones and devices without WebGL see the list first. */
export function NetworkView({ network }: { network: Network }) {
  const t = useTranslations("network");
  const isWide = useMediaQuery("(min-width: 768px)");
  const isStill = useMediaQuery("(prefers-reduced-motion: reduce)");
  const canDraw = useWebGl();
  const [choice, setChoice] = useState<(typeof views)[number] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const view = choice ?? (isWide && canDraw ? "scene" : "list");
  const { nodes, routes } = network;

  return (
    <>
      <div
        role="group"
        aria-label={t("view")}
        className="flex flex-wrap gap-1 self-start rounded-lg border bg-secondary p-1"
      >
        {views.map((key) => (
          <Button
            key={key}
            variant="ghost"
            className="text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-panel md:min-h-9"
            aria-pressed={view === key}
            onClick={() => setChoice(key)}
          >
            {t(`views.${key}`)}
          </Button>
        ))}
      </div>
      {view === "scene" && !canDraw && <p role="status">{t("noWebGl")}</p>}
      {view === "scene" && canDraw ? (
        <div className="grid items-start gap-4 2xl:grid-cols-[1fr_20rem]">
          <NetworkScene
            network={network}
            isStill={isStill}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <NetworkPanel
            node={nodes.find(({ id }) => id === selectedId)}
            route={routes.find(({ id }) => id === selectedId)}
          />
        </div>
      ) : (
        <NetworkList nodes={nodes} routes={routes} />
      )}
    </>
  );
}
