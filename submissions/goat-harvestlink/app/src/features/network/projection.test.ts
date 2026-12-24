import { describe, expect, it } from "vitest";
import {
  arcPoint,
  MAP_SIZE,
  projectPlaces,
  ringOffsets,
  separateSigns,
  spreadTowns,
  townRadius,
  type Disc,
} from "./projection";

const okara = { code: "okara", latitude: 30.81, longitude: 73.45 };
const lahore = { code: "lahore", latitude: 31.55, longitude: 74.34 };
const multan = { code: "multan", latitude: 30.2, longitude: 71.47 };

describe("projectPlaces", () => {
  const points = projectPlaces([okara, lahore, multan]);
  const all = [...points.values()];

  it("puts east to the right and north to the back", () => {
    expect(points.get("lahore")!.x).toBeGreaterThan(points.get("okara")!.x);
    expect(points.get("lahore")!.z).toBeLessThan(points.get("okara")!.z);
  });

  it("fits everything on the map around the middle", () => {
    const xs = all.map(({ x }) => x);
    const zs = all.map(({ z }) => z);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(MAP_SIZE);
    expect(Math.max(...xs) + Math.min(...xs)).toBeCloseTo(0);
    expect(Math.max(...zs) + Math.min(...zs)).toBeCloseTo(0);
    expect(Math.max(...zs) - Math.min(...zs)).toBeLessThan(MAP_SIZE);
  });

  it("keeps the proportions of real distances", () => {
    const length = (from: string, to: string) => {
      const [a, b] = [points.get(from)!, points.get(to)!];
      return Math.hypot(a.x - b.x, a.z - b.z);
    };
    // Straight lines: Okara to Lahore 118 km, Okara to Multan 201 km.
    expect(length("okara", "multan") / length("okara", "lahore")).toBeCloseTo(
      201 / 118,
      1,
    );
  });

  it("puts a single town in the middle, and nothing without towns", () => {
    expect(projectPlaces([okara]).get("okara")).toEqual({ x: 0, z: 0 });
    expect(projectPlaces([]).size).toBe(0);
  });
});

describe("ringOffsets", () => {
  it("leaves one element in the middle", () => {
    expect(ringOffsets(0)).toEqual([]);
    expect(ringOffsets(1)).toEqual([{ x: 0, z: 0 }]);
  });

  it.each([2, 5, 30])("keeps %s elements apart", (count) => {
    const points = ringOffsets(count);
    expect(points).toHaveLength(count);
    for (const [index, a] of points.entries()) {
      for (const b of points.slice(index + 1)) {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(4.4);
      }
    }
  });
});

describe("spreadTowns", () => {
  const disc = (code: string, x: number, z: number, radius = 5) => ({
    code,
    x,
    z,
    radius,
  });

  it("moves only towns that would cover each other, in the same direction", () => {
    const { towns } = spreadTowns([
      disc("okara", 0, 0),
      disc("depalpur", 2, 0),
      disc("multan", -60, 10),
    ]);
    const [okara, depalpur, multan] = towns as [Disc, Disc, Disc];
    expect(depalpur.x - okara.x).toBeCloseTo(10);
    expect(depalpur.z).toBeCloseTo(okara.z);
    // Okara moved 4 to the west and Multan did not.
    expect(okara.x - multan.x).toBeCloseTo(56);
  });

  it("separates many towns, also on the same spot", () => {
    const { towns } = spreadTowns(
      Array.from({ length: 12 }, (_, index) =>
        disc(String(index), index % 4, index % 3, townRadius(index)),
      ),
    );
    for (const [index, a] of towns.entries()) {
      for (const b of towns.slice(index + 1)) {
        const gap = Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius;
        expect(gap).toBeGreaterThan(-0.5);
      }
    }
  });

  it("puts everything in the middle and measures it", () => {
    const map = spreadTowns([disc("a", 10, 0), disc("b", 50, 30)]);
    expect([map.width, map.depth]).toEqual([50, 40]);
    expect(map.towns.map(({ x, z }) => [x, z])).toEqual([
      [-20, -15],
      [20, 15],
    ]);
  });
});

it("raises a route between its two ends", () => {
  const [from, to] = [
    { x: 0, z: 0 },
    { x: 30, z: 40 },
  ];
  expect(arcPoint(from, to, 0)).toEqual([0, 0.4, 0]);
  expect(arcPoint(from, to, 1)).toEqual([30, 0.4, 40]);
  expect(arcPoint(from, to, 0.5)[1]).toBeCloseTo(0.4 + 3 + 50 * 0.22);
});

describe("separateSigns", () => {
  it("leaves signs that do not touch where they are", () => {
    const spots = [
      { left: 0, top: 0 },
      { left: 26, top: 5 },
    ];
    expect(separateSigns(spots, 26)).toEqual(spots);
  });

  it("frees a crowd of signs, also on the same spot", () => {
    const signs = separateSigns(
      Array.from({ length: 20 }, (_, index) => ({ left: index % 5, top: index % 3 })),
      26,
    );
    for (const [index, a] of signs.entries()) {
      for (const b of signs.slice(index + 1)) {
        const gap = Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top));
        // The buttons are 24 pixels wide.
        expect(gap).toBeGreaterThan(24);
      }
    }
  });
});
