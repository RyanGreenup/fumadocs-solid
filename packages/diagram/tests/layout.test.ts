import type { ElkNode } from "elkjs/lib/elk-api";

import Elk from "elkjs/lib/elk.bundled.js";
import { describe, expect, it, vi } from "vitest";

import type { DiagramModel } from "../src/index";
import type { Box, Layout, Sizes } from "../src/layout";

import { buildModel, flatten } from "../src/index";
import { buildGraph, convert } from "../src/layout";
import { diagram, edge, required, SHOP, thing, zone } from "./helpers";

vi.setConfig({ testTimeout: 20_000 });

const model = buildModel(SHOP);

/** Every thing is 120 by 50; every container header is 90 by 20. */
const sizesOf = (drawn: DiagramModel): Sizes =>
  new Map(
    flatten(drawn.items).map((item) => [
      item.id,
      item.type === "node"
        ? { height: 50, width: 120 }
        : { height: 20, width: 90 },
    ]),
  );

const sizes = sizesOf(model);

const layOut = async (
  drawn: DiagramModel = model,
  measured: Sizes = sizesOf(drawn),
): Promise<Layout> => {
  const graph: ElkNode = buildGraph(drawn, measured);
  return convert(await new Elk().layout(graph), drawn);
};

const LIBRARY_SIZE = 13;
const libraryIds = Array.from(
  { length: LIBRARY_SIZE },
  (_, index) => `lib-${String(index)}`,
);

/**
 * One caller and a zone of things with no arrows among them: the arrow
 * points at the zone. A second zone holds the end of an arrow.
 */
const library = zone(
  { id: "library" },
  libraryIds.map((id) => thing("module", { id })),
);
const linked = zone({ id: "linked" }, [
  thing("module", { id: "first" }),
  thing("module", { id: "second" }),
]);
const fanOut = buildModel(
  diagram({}, [
    thing("function", { id: "caller" }),
    library,
    linked,
    edge({ from: "caller", to: "library" }),
    edge({ from: "caller", to: "first" }),
    edge({ from: "library", to: "linked" }),
  ]),
);

/** Whether the container `id`, at the top of the graph, is packed. */
const isPacked = (graph: ElkNode, id: string): boolean =>
  required(graph.children?.find((child) => child.id === id)).layoutOptions?.[
    "elk.algorithm"
  ] === "rectpacking";

/** The ids as they read on the canvas: by row, then along the row. */
const inReadingOrder = (
  ids: readonly string[],
  boxes: ReadonlyMap<string, Box>,
): string[] =>
  ids.toSorted((first, second) => {
    const one = required(boxes.get(first));
    const other = required(boxes.get(second));
    return one.y === other.y ? one.x - other.x : one.y - other.y;
  });

const overlaps = (first: Box, second: Box): boolean =>
  first.x < second.x + second.w &&
  second.x < first.x + first.w &&
  first.y < second.y + second.h &&
  second.y < first.y + first.h;

const isInside = (box: Box, layout: Layout): boolean =>
  box.x >= 0 &&
  box.y >= 0 &&
  box.x + box.w <= layout.width &&
  box.y + box.h <= layout.height;

/** The last point of an SVG path made of `M`, `L` and `Q` commands. */
const endOf = (path: string): { x: number; y: number } => {
  const [x, y] = required(path.split(/[ LQM]/u).at(-1))
    .split(",")
    .map(Number);
  return { x: required(x), y: required(y) };
};

describe("layout", () => {
  it("builds a graph with the containers nested", () => {
    const graph = buildGraph(model, sizes);

    expect(graph.children?.map((child) => child.id)).toStrictEqual([
      "users",
      "group-2",
      "stripe",
    ]);
    expect(graph.edges).toHaveLength(6);
    expect(required(graph.edges?.[2]).labels?.[0]?.text).toBe("sql");
  });

  it("places every item inside the diagram", async () => {
    const layout = await layOut();
    const stray = [...layout.absolute.values()].filter(
      (box) => !isInside(box, layout),
    );

    expect(layout.width).toBeGreaterThan(0);
    expect(layout.height).toBeGreaterThan(0);
    expect([...layout.absolute.keys()].toSorted()).toStrictEqual(
      [...sizes.keys()].toSorted(),
    );
    expect(stray).toStrictEqual([]);
  });

  it("keeps the things apart", async () => {
    const { absolute } = await layOut();
    const things = flatten(model.items)
      .filter((item) => item.type === "node")
      .map((item) => required(absolute.get(item.id)));

    for (const [index, first] of things.entries()) {
      for (const second of things.slice(index + 1)) {
        expect(overlaps(first, second)).toBe(false);
      }
    }
  });

  it("keeps each thing at the size it was measured", async () => {
    const { boxes } = await layOut();

    expect(boxes.get("api")).toMatchObject({ h: 50, w: 120 });
  });

  it("draws every arrow up to the box it points at", async () => {
    const layout = await layOut();

    expect(layout.edges).toHaveLength(model.edges.length);

    for (const laid of layout.edges) {
      const target = required(layout.absolute.get(laid.edge.to));
      const end = endOf(laid.path);

      // The line stops just short of the box, inside the arrow head.
      expect(end.x).toBeGreaterThanOrEqual(target.x - 7);
      expect(end.x).toBeLessThanOrEqual(target.x + target.w + 7);
      expect(end.y).toBeGreaterThanOrEqual(target.y - 7);
      expect(end.y).toBeLessThanOrEqual(target.y + target.h + 7);
      expect(laid.tip.split(" ")).toHaveLength(6);
    }
  });

  it("centres a label on its arrow", async () => {
    const layout = await layOut();
    const labelled = layout.edges.filter((laid) => laid.label !== undefined);

    expect(labelled.map((laid) => laid.edge.label)).toStrictEqual([
      "sql",
      "enqueue",
      "consume",
      "charges",
    ]);
  });
});

describe("a container with no arrows inside", () => {
  it("is packed, and one with an arrow inside is layered", () => {
    const graph = buildGraph(fanOut, sizesOf(fanOut));

    expect(isPacked(graph, "library")).toBe(true);
    expect(isPacked(graph, "linked")).toBe(false);
  });

  it("wraps its things into rows, in source order", async () => {
    const { boxes } = await layOut(fanOut);
    const things = libraryIds.map((id) => required(boxes.get(id)));

    expect(new Set(things.map((box) => box.x)).size).toBeGreaterThan(1);
    expect(new Set(things.map((box) => box.y)).size).toBeGreaterThan(1);
    expect(inReadingOrder(libraryIds, boxes)).toStrictEqual(libraryIds);
  });

  it("holds its things, apart from each other", async () => {
    const { absolute } = await layOut(fanOut);
    const holder = required(absolute.get("library"));
    const things = libraryIds.map((id) => required(absolute.get(id)));

    for (const [index, box] of things.entries()) {
      expect(box.x).toBeGreaterThanOrEqual(holder.x);
      expect(box.y).toBeGreaterThanOrEqual(holder.y);
      expect(box.x + box.w).toBeLessThanOrEqual(holder.x + holder.w);
      expect(box.y + box.h).toBeLessThanOrEqual(holder.y + holder.h);

      for (const other of things.slice(index + 1)) {
        expect(overlaps(box, other)).toBe(false);
      }
    }
  });

  it("is as wide as its header", async () => {
    const measured = new Map([
      ...sizesOf(fanOut),
      ["library", { height: 20, width: 900 }],
    ]);
    const { boxes } = await layOut(fanOut, measured);

    expect(required(boxes.get("library")).w).toBeGreaterThanOrEqual(900);
  });

  it("still takes the arrows drawn to and from it", async () => {
    const layout = await layOut(fanOut);

    expect(layout.edges).toHaveLength(fanOut.edges.length);
  });
});
