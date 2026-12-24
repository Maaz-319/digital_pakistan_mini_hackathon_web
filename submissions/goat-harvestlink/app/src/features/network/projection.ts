// From latitude and longitude to a flat stylized plane. docs/SYSTEM_ARCHITECTURE.md section 6.
export type Place = { code: string; latitude: number; longitude: number };
/** x grows to the east, z to the south, as in the scene. */
export type Point = { x: number; z: number };

/** The longer side of the map in scene units. */
export const MAP_SIZE = 100;
/** Room for one element beside another in the same town. */
const NODE_SPACING = 4.8;
/** Half of the largest shape, with a little space around it. */
const NODE_ROOM = 2.4;

/** A degree of longitude is shorter in the north, so it is scaled by the central latitude. */
export function projectPlaces(places: Place[]): Map<string, Point> {
  const latitudes = places.map(({ latitude }) => latitude);
  const longitudes = places.map(({ longitude }) => longitude);
  const [south, north] = [Math.min(...latitudes), Math.max(...latitudes)];
  const [west, east] = [Math.min(...longitudes), Math.max(...longitudes)];
  const middle = { latitude: (south + north) / 2, longitude: (west + east) / 2 };
  const shrink = Math.cos((middle.latitude * Math.PI) / 180);
  const longest = Math.max((east - west) * shrink, north - south);
  // One town alone stands in the middle.
  const scale = longest > 0 ? MAP_SIZE / longest : 0;
  return new Map(
    places.map(({ code, latitude, longitude }) => [
      code,
      {
        x: (longitude - middle.longitude) * shrink * scale,
        // Adding 0 turns -0 into 0.
        z: (middle.latitude - latitude) * scale + 0,
      },
    ]),
  );
}

function ringRadius(count: number): number {
  if (count <= 1) return 0;
  return Math.max(NODE_SPACING / 2, (count * NODE_SPACING) / (2 * Math.PI));
}

/** The radius of the ground that a town with this many elements needs. */
export const townRadius = (count: number): number => ringRadius(count) + NODE_ROOM;

export type Disc = Point & { code: string; radius: number };

/**
 * Pushes towns apart that would cover each other, each by the same distance, and puts the
 * result in the middle. Neighbours stay in the same direction.
 */
export function spreadTowns(towns: Disc[]): {
  towns: Disc[];
  width: number;
  depth: number;
} {
  const discs = towns.map((town) => ({ ...town }));
  for (let round = 0; round < 200; round += 1) {
    let isMoved = false;
    for (const [index, a] of discs.entries()) {
      for (const b of discs.slice(index + 1)) {
        const [x, z] = [b.x - a.x, b.z - a.z];
        const distance = Math.hypot(x, z);
        const missing = a.radius + b.radius - distance;
        if (missing <= 0.01) continue;
        // Two towns on the same spot move apart from west to east.
        const [east, south] = distance > 0 ? [x / distance, z / distance] : [1, 0];
        a.x -= (east * missing) / 2;
        a.z -= (south * missing) / 2;
        b.x += (east * missing) / 2;
        b.z += (south * missing) / 2;
        isMoved = true;
      }
    }
    if (!isMoved) break;
  }
  const west = Math.min(...discs.map(({ x, radius }) => x - radius));
  const east = Math.max(...discs.map(({ x, radius }) => x + radius));
  const north = Math.min(...discs.map(({ z, radius }) => z - radius));
  const south = Math.max(...discs.map(({ z, radius }) => z + radius));
  return {
    towns: discs.map((disc) => ({
      ...disc,
      x: disc.x - (west + east) / 2,
      z: disc.z - (north + south) / 2,
    })),
    width: east - west,
    depth: south - north,
  };
}

/** Elements of one town stand on a small ring, so that they do not cover each other. */
export function ringOffsets(count: number): Point[] {
  if (count <= 1) return Array.from({ length: count }, () => ({ x: 0, z: 0 }));
  const radius = ringRadius(count);
  return Array.from({ length: count }, (_, index) => {
    const angle = (2 * Math.PI * index) / count;
    return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
  });
}

/** A place on the raised arc between two points. `share` runs from 0 to 1. */
export function arcPoint(
  from: Point,
  to: Point,
  share: number,
): [number, number, number] {
  const height = 3 + Math.hypot(to.x - from.x, to.z - from.z) * 0.22;
  return [
    from.x + (to.x - from.x) * share,
    0.4 + 4 * height * share * (1 - share),
    from.z + (to.z - from.z) * share,
  ];
}

export type Spot = { left: number; top: number };

/** Moves square signs of this size on the screen until none covers another. */
export function separateSigns(spots: Spot[], size: number): Spot[] {
  const signs = spots.map((spot) => ({ ...spot }));
  for (let round = 0; round < 60; round += 1) {
    let isMoved = false;
    for (const [index, a] of signs.entries()) {
      for (const b of signs.slice(index + 1)) {
        const [right, down] = [b.left - a.left, b.top - a.top];
        const missing = [size - Math.abs(right), size - Math.abs(down)] as const;
        if (missing[0] <= 0.01 || missing[1] <= 0.01) continue;
        // The shorter way, so that a sign stays near its shape.
        if (missing[0] <= missing[1]) {
          const step = ((right < 0 ? -1 : 1) * missing[0]) / 2;
          a.left -= step;
          b.left += step;
        } else {
          const step = ((down < 0 ? -1 : 1) * missing[1]) / 2;
          a.top -= step;
          b.top += step;
        }
        isMoved = true;
      }
    }
    if (!isMoved) break;
  }
  return signs;
}
