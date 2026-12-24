"use client";

import { Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  Minus,
  Plus,
  RotateCcw,
  Route as RouteIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import { Object3D, Vector3, type Group, type InstancedMesh } from "three";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Network, NetworkNode, NetworkRoute } from "../nodes";
import {
  arcPoint,
  projectPlaces,
  ringOffsets,
  separateSigns,
  spreadTowns,
  townRadius,
  type Point,
} from "../projection";
import { nodeKinds, type NodeKind } from "../schema";
import { kindIcons } from "./kinds";

type Placed = NetworkNode & { point: Point };
type PlacedRoute = NetworkRoute & { start: Point; stop: Point };
type Select = (id: string) => void;

const SILO_HEIGHT = 5;
const LOWEST = 0.5;
const HIGHEST = { lot: 4, requirement: 8 };
/** With more elements than this, a sign on each one would only cover the others. */
const MAX_SIGNS = 80;
const ARC_STEPS = 32;
const FIELD_OF_VIEW = 42;
/** Room for the names around the outer towns. */
const MARGIN = 5;
/** Signs stand in front of their shapes, so that both can be seen. */
const SIGN_OFFSET = 2.4;
/** In pixels: the button and a small space. */
const SIGN_SIZE = 26;

/** The design tokens of globals.css, because three.js cannot read CSS variables. */
function readColors() {
  const styles = getComputedStyle(document.documentElement);
  const read = (token: string) => styles.getPropertyValue(`--${token}`).trim();
  return {
    lot: read("secondary-action"),
    requirement: read("active"),
    facility: read("accent-ochre"),
    shell: read("input"),
    vehicle: read("quiet"),
    selected: read("destructive"),
    proposed: read("waiting"),
    agreed: read("primary"),
    moving: read("active"),
    delivered: read("input"),
  };
}
type Colors = ReturnType<typeof readColors>;

function pointOf(points: Map<string, Point>, code: string): Point {
  const { x, z } = points.get(code) ?? { x: 0, z: 0 };
  return { x, z };
}

function placeNetwork({ nodes, routes, towns }: Network) {
  // Map.groupBy() is missing in the oldest browsers that the app supports.
  const byTown = new Map<string, NetworkNode[]>();
  for (const node of nodes) {
    byTown.set(node.townCode, [...(byTown.get(node.townCode) ?? []), node]);
  }
  const points = projectPlaces(towns);
  const radiusOf = (code: string) => townRadius(byTown.get(code)?.length ?? 0);
  const map = spreadTowns(
    towns.map(({ code }) => ({
      code,
      ...pointOf(points, code),
      radius: radiusOf(code),
    })),
  );
  const centers = new Map(map.towns.map((town) => [town.code, town]));
  const placed = [...byTown].flatMap(([code, members]) => {
    const { x, z } = pointOf(centers, code);
    const offsets = ringOffsets(members.length);
    return members.map((node, index): Placed => {
      const offset = offsets[index] ?? { x: 0, z: 0 };
      return { ...node, point: { x: x + offset.x, z: z + offset.z } };
    });
  });
  const nodePoints = new Map(placed.map(({ id, point }) => [id, point]));
  const endPoint = ({ nodeId, townCode }: NetworkRoute["from"]) =>
    (nodeId && nodePoints.get(nodeId)) || pointOf(centers, townCode);
  return {
    placed,
    placedRoutes: routes.map((route): PlacedRoute => ({
      ...route,
      start: endPoint(route.from),
      stop: endPoint(route.to),
    })),
    towns: towns.map(({ code, name }) => {
      const { x, z } = pointOf(centers, code);
      return { code, name, x, z: z + radiusOf(code) + SIGN_OFFSET };
    }),
    width: map.width + 2 * MARGIN,
    // The names stand in front, where the view is closest.
    depth: map.depth + 5 * MARGIN,
  };
}

/** The share of a store that is in use. */
const usedShare = ({ amountKg, totalKg }: NetworkNode): number =>
  totalKg ? 1 - amountKg / totalKg : 0;

type ShapesProps = {
  nodes: Placed[];
  color: string;
  heightOf: (node: Placed) => number;
  /** Where the lower side stands. */
  floor?: number;
  opacity?: number;
  onSelect: Select;
  children: ReactNode;
};

/** All elements of one shape in a single draw call. */
function Shapes(props: ShapesProps) {
  const { nodes, color, heightOf, floor = 0, opacity = 1, onSelect, children } = props;
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const helper = new Object3D();
    for (const [index, node] of nodes.entries()) {
      const height = heightOf(node);
      helper.position.set(node.point.x, floor + height / 2, node.point.z);
      helper.scale.set(1, height, 1);
      helper.updateMatrix();
      mesh.current.setMatrixAt(index, helper.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    // Without it, clicks are compared with the place of a single element.
    mesh.current.computeBoundingSphere();
    invalidate();
  }, [nodes, heightOf, floor, invalidate]);

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    const node = event.instanceId === undefined ? undefined : nodes[event.instanceId];
    if (node) onSelect(node.id);
  }

  if (nodes.length === 0) return null;
  return (
    <instancedMesh
      key={nodes.length}
      ref={mesh}
      args={[undefined, undefined, nodes.length]}
      onClick={handleClick}
    >
      {children}
      <meshLambertMaterial
        color={color}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity === 1}
      />
    </instancedMesh>
  );
}

function Elements({
  nodes,
  colors,
  onSelect,
}: {
  nodes: Placed[];
  colors: Colors;
  onSelect: Select;
}) {
  const groups = useMemo(() => {
    const of = (kind: NodeKind) => nodes.filter((node) => node.kind === kind);
    const lots = of("lot");
    const requirements = of("requirement");
    // Harvests and requirements share one scale, so that they can be compared.
    const largest = Math.max(
      1,
      ...[...lots, ...requirements].map(({ amountKg }) => amountKg),
    );
    const scaled = (highest: number) => (node: Placed) =>
      Math.max(LOWEST, (node.amountKg / largest) * highest);
    return {
      lots,
      requirements,
      facilities: of("facility"),
      vehicles: of("vehicle"),
      lotHeight: scaled(HIGHEST.lot),
      requirementHeight: scaled(HIGHEST.requirement),
    };
  }, [nodes]);
  const { lots, requirements, facilities, vehicles } = groups;
  return (
    <>
      <Shapes
        nodes={lots}
        color={colors.lot}
        heightOf={groups.lotHeight}
        onSelect={onSelect}
      >
        <cylinderGeometry args={[1.4, 1.4, 1, 20]} />
      </Shapes>
      <Shapes
        nodes={requirements}
        color={colors.requirement}
        heightOf={groups.requirementHeight}
        onSelect={onSelect}
      >
        <boxGeometry args={[2.2, 1, 2.2]} />
      </Shapes>
      <Shapes
        nodes={facilities}
        color={colors.facility}
        heightOf={siloFill}
        onSelect={onSelect}
      >
        <cylinderGeometry args={[1.2, 1.2, 1, 20]} />
      </Shapes>
      <Shapes
        nodes={facilities}
        color={colors.shell}
        heightOf={siloHeight}
        opacity={0.35}
        onSelect={onSelect}
      >
        <cylinderGeometry args={[1.5, 1.5, 1, 20, 1, true]} />
      </Shapes>
      <Shapes
        nodes={facilities}
        color={colors.facility}
        heightOf={one}
        floor={SILO_HEIGHT - 0.5}
        onSelect={onSelect}
      >
        <sphereGeometry args={[1.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </Shapes>
      <Shapes nodes={vehicles} color={colors.vehicle} heightOf={one} onSelect={onSelect}>
        <cylinderGeometry args={[1.5, 1.5, 1, 3]} />
      </Shapes>
    </>
  );
}
const one = () => 1;
const siloHeight = () => SILO_HEIGHT;
const siloFill = (node: Placed) => Math.max(0.1, usedShare(node) * SILO_HEIGHT);

/** Goes from start to end again and again. Stands in the middle without motion. */
function Marker({
  route,
  color,
  isStill,
}: {
  route: PlacedRoute;
  color: string;
  isStill: boolean;
}) {
  const group = useRef<Group>(null);
  const { start, stop } = route;
  useFrame(({ clock, invalidate }) => {
    if (isStill) return;
    group.current?.position.set(...arcPoint(start, stop, (clock.elapsedTime / 7) % 1));
    invalidate();
  });
  return (
    <group ref={group} position={arcPoint(start, stop, 0.5)}>
      <mesh>
        <sphereGeometry args={[1.1, 16, 12]} />
        <meshLambertMaterial color={color} />
      </mesh>
    </group>
  );
}

/** A real button on the picture, so that the keyboard and screen readers reach it. */
function Sign({
  name,
  isSelected,
  onSelect,
  children,
}: {
  name: string;
  isSelected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={isSelected}
      onClick={onSelect}
      className={cn(
        "group pointer-events-auto relative flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border bg-card text-foreground hover:z-10",
        isSelected ? "border-2 border-destructive" : "border-input",
      )}
    >
      {children}
      <span
        aria-hidden
        dir="auto"
        className={cn(
          "pointer-events-none absolute bottom-full mb-1 rounded-md border bg-card px-2 text-xs whitespace-nowrap group-hover:block group-focus-visible:block",
          !isSelected && "hidden",
        )}
      >
        {name}
      </span>
    </button>
  );
}

type Position = [number, number, number];
type Anchor = {
  key: string;
  position: Position;
  /** Names of towns only lie behind the signs. */
  isSign: boolean;
  content: ReactNode;
};

/** Keeps the signs of the layer above the picture at their places in the scene. */
function FollowScene({
  anchors,
  onMove,
}: {
  anchors: Anchor[];
  onMove: (index: number, left: number, top: number, isVisible: boolean) => void;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const lastView = useRef("");
  useLayoutEffect(() => {
    lastView.current = "";
    invalidate();
  }, [anchors, invalidate]);
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    // A moving load draws many frames from the same place.
    const view = [...camera.matrixWorld.elements, size.width, size.height].join();
    if (view === lastView.current) return;
    lastView.current = view;
    const point = new Vector3();
    const places = anchors.map(({ position, isSign }, index) => {
      point.set(...position).project(camera);
      return {
        index,
        isSign,
        isVisible: point.z < 1,
        left: ((point.x + 1) / 2) * size.width,
        top: ((1 - point.y) / 2) * size.height,
      };
    });
    const signs = places.filter(({ isSign, isVisible }) => isSign && isVisible);
    const separated = separateSigns(signs, SIGN_SIZE);
    const moved = new Map(signs.map(({ index }, order) => [index, separated[order]]));
    for (const place of places) {
      const { left, top } = moved.get(place.index) ?? place;
      onMove(place.index, left, top, place.isVisible);
    }
  });
  return null;
}

/** Looks at the whole map, on a wide screen and on a phone. */
function FitCamera({ width, depth }: { width: number; depth: number }) {
  const get = useThree((state) => state.get);
  const aspect = useThree(({ size }) => size.width / size.height);
  useLayoutEffect(() => {
    const { camera, invalidate } = get();
    const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    // The map leans back by 45 degrees, so its depth looks shorter.
    const distance = Math.max(
      width / 2 / (slope * aspect) + depth / 3,
      (depth * Math.SQRT1_2) / 2 / slope + depth / 3,
    );
    camera.position.set(0, distance * Math.SQRT1_2, distance * Math.SQRT1_2);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [get, aspect, width, depth]);
  return null;
}

type NetworkSceneProps = {
  network: Network;
  /** The person asked for less motion. */
  isStill: boolean;
  selectedId: string | null;
  onSelect: Select;
};
type WorldProps = Omit<NetworkSceneProps, "network"> & {
  placed: Placed[];
  placedRoutes: PlacedRoute[];
  colors: Colors;
};

function World(props: WorldProps) {
  const { placed, placedRoutes, isStill, selectedId, onSelect, colors } = props;
  const selected = placed.find(({ id }) => id === selectedId);
  return (
    <>
      <ambientLight intensity={1.6} />
      <directionalLight position={[30, 60, 40]} intensity={1.8} />
      <Elements nodes={placed} colors={colors} onSelect={onSelect} />
      {selected && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[selected.point.x, 0.05, selected.point.z]}
        >
          <ringGeometry args={[1.9, 2.4, 32]} />
          <meshBasicMaterial color={colors.selected} />
        </mesh>
      )}
      {placedRoutes.map((route) => {
        const { id, line, start, stop } = route;
        return (
          <group key={id}>
            <Line
              points={Array.from({ length: ARC_STEPS + 1 }, (_, step) =>
                arcPoint(start, stop, step / ARC_STEPS),
              )}
              color={id === selectedId ? colors.selected : colors[line]}
              lineWidth={id === selectedId ? 5 : 3}
              dashed={line === "proposed"}
              dashSize={1.6}
              gapSize={1.1}
              transparent
              opacity={line === "delivered" ? 0.55 : 1}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(id);
              }}
            />
            {line === "moving" && (
              <Marker route={route} color={colors.moving} isStill={isStill} />
            )}
          </group>
        );
      })}
    </>
  );
}

const lines = ["proposed", "agreed", "moving", "delivered"] as const;

/** What the shapes and lines mean. */
function Legend({ colors }: { colors: Colors }) {
  const t = useTranslations("network");
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {nodeKinds.map((kind) => {
        const Icon = kindIcons[kind];
        return (
          <li key={kind} className="flex items-center gap-1.5">
            <Icon
              aria-hidden
              className="size-4"
              strokeWidth={1.75}
              style={{ color: colors[kind] }}
            />
            {t(`shapes.${kind}`)}
          </li>
        );
      })}
      {lines.map((line) => (
        <li key={line} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="w-6 border-t-3"
            style={{
              borderColor: colors[line],
              borderStyle: line === "proposed" ? "dashed" : "solid",
              opacity: line === "delivered" ? 0.55 : 1,
            }}
          />
          {t(`lines.${line}`)}
        </li>
      ))}
    </ul>
  );
}

/** The map in 3D. Drawn only when something changes or a load is moving. */
export function NetworkScene(props: NetworkSceneProps) {
  const t = useTranslations("network");
  const { network, selectedId, onSelect } = props;
  const [colors] = useState(readColors);
  // A new number builds the controls and the first view again.
  const [version, setVersion] = useState(0);
  const layer = useRef<HTMLDivElement>(null);
  const { placed, placedRoutes, towns, width, depth } = useMemo(
    () => placeNetwork(network),
    [network],
  );
  const anchors = useMemo((): Anchor[] => {
    const sign = (id: string, name: string, Icon: LucideIcon) => (
      <Sign name={name} isSelected={id === selectedId} onSelect={() => onSelect(id)}>
        <Icon aria-hidden className="size-4" strokeWidth={1.75} />
      </Sign>
    );
    return [
      ...towns.map(({ code, name, x, z }) => ({
        key: code,
        position: [x, 0, z] satisfies Position,
        isSign: false,
        content: (
          <span className="block -translate-x-1/2 rounded-md bg-card/85 px-1.5 text-xs font-medium whitespace-nowrap">
            {name}
          </span>
        ),
      })),
      ...placedRoutes.map(({ id, start, stop, from, to, crop }) => ({
        key: id,
        position: arcPoint(start, stop, 0.5),
        isSign: true,
        content: sign(
          id,
          t("routeName", { from: from.town, to: to.town, crop }),
          RouteIcon,
        ),
      })),
      ...placed
        .filter(({ id }) => placed.length <= MAX_SIGNS || id === selectedId)
        .map(({ id, kind, title, town, point }) => ({
          key: id,
          position: [point.x, 0, point.z + SIGN_OFFSET] satisfies Position,
          isSign: true,
          content: sign(
            id,
            t("nodeName", { kind: t(`one.${kind}`), name: title, town }),
            kindIcons[kind],
          ),
        })),
    ];
  }, [placed, placedRoutes, towns, selectedId, onSelect, t]);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);

  /** Runs for every frame, so it changes the element and not the state. */
  function moveSign(index: number, left: number, top: number, isVisible: boolean) {
    const element = layer.current?.children[index];
    if (!(element instanceof HTMLElement)) return;
    element.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    element.style.visibility = isVisible ? "visible" : "hidden";
  }

  function zoom(factor: number) {
    const view = controls.current;
    if (!view) return;
    const distance = view.object.position.distanceTo(view.target) * factor;
    if (distance < view.minDistance || distance > view.maxDistance) return;
    view.object.position.sub(view.target).multiplyScalar(factor).add(view.target);
    view.update();
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {/* The picture is placed from the left in every language. */}
      <div
        role="group"
        aria-label={t("picture")}
        className="relative isolate h-[60vh] min-h-96 overflow-hidden rounded-lg border bg-muted"
      >
        <div dir="ltr" className="absolute inset-0">
          <Canvas
            frameloop="demand"
            dpr={[1, 1.5]}
            camera={{ fov: FIELD_OF_VIEW, near: 1, far: 1000 }}
          >
            <World
              {...props}
              placed={placed}
              placedRoutes={placedRoutes}
              colors={colors}
            />
            <FitCamera key={`fit ${version}`} width={width} depth={depth} />
            <FollowScene anchors={anchors} onMove={moveSign} />
            {/* The wheel stays with the page. */}
            <OrbitControls
              key={version}
              ref={controls}
              makeDefault
              enableDamping={false}
              enableZoom={false}
              minDistance={20}
              maxDistance={500}
              maxPolarAngle={Math.PI / 2.2}
            />
          </Canvas>
          <div ref={layer} className="pointer-events-none absolute inset-0">
            {anchors.map(({ key, content }) => (
              <div
                key={key}
                className="invisible absolute start-0 top-0 hover:z-10 has-focus-visible:z-10 has-aria-pressed:z-10"
              >
                {content}
              </div>
            ))}
          </div>
        </div>
        <div className="absolute end-2 top-2 z-10 flex flex-col gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("zoomIn")}
            onClick={() => zoom(0.8)}
          >
            <Plus aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("zoomOut")}
            onClick={() => zoom(1.25)}
          >
            <Minus aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("reset")}
            onClick={() => setVersion(version + 1)}
          >
            <RotateCcw aria-hidden />
          </Button>
        </div>
      </div>
      <Legend colors={colors} />
      <p className="text-sm text-muted-foreground">{t("help")}</p>
    </div>
  );
}
