import type {
  ElkExtendedEdge,
  ElkNode,
  ElkPoint,
  LayoutOptions,
} from "elkjs/lib/elk-api";

import type { DiagramEdge, DiagramItem, DiagramModel } from "./model";
import type { Direction } from "./vocabulary";

import { flatten } from "./model";

/*
 * The diagram as a graph for the ELK layout engine, and the engine's answer
 * as boxes and arrow paths. Nothing here touches the DOM: sizes come in, and
 * positions go out.
 */

interface Size {
  readonly height: number;
  readonly width: number;
}

/**
 * How big each item is, by id
 *
 * For a thing, its whole box. For a container, its header: the engine sizes
 * the container around what it holds, with room for the header on top.
 */
type Sizes = ReadonlyMap<string, Size>;

interface Box {
  readonly h: number;
  readonly w: number;
  readonly x: number;
  readonly y: number;
}

/** One arrow, ready to draw. */
interface LaidEdge {
  readonly edge: DiagramEdge;
  /** Its place in the model's `edges`. */
  readonly index: number;
  /** The centre of its label, when it has one. */
  readonly label?: ElkPoint | undefined;
  /** The SVG path of the line, with rounded corners. */
  readonly path: string;
  /** The points of the arrow head, for an SVG polygon. */
  readonly tip: string;
}

interface Layout {
  /** Each item's box, measured from the diagram's top left corner. */
  readonly absolute: ReadonlyMap<string, Box>;
  /** Each item's box, measured from the container that holds it. */
  readonly boxes: ReadonlyMap<string, Box>;
  readonly edges: readonly LaidEdge[];
  readonly height: number;
  readonly width: number;
}

const ROOT = "__root";

const SPACING: LayoutOptions = {
  "elk.layered.spacing.edgeEdgeBetweenLayers": "10",
  "elk.layered.spacing.edgeNodeBetweenLayers": "18",
  "elk.layered.spacing.nodeNodeBetweenLayers": "46",
  "elk.spacing.edgeEdge": "10",
  "elk.spacing.edgeLabel": "3",
  "elk.spacing.edgeNode": "16",
  "elk.spacing.nodeNode": "26",
};

/**
 * How a container is laid out when no arrow starts or ends inside it:
 * packed into rows, in source order. Layers have nothing to order such
 * things by, and would put them all in one long line.
 */
const PACKED: LayoutOptions = {
  "elk.algorithm": "rectpacking",
  "elk.hierarchyHandling": "SEPARATE_CHILDREN",
};

const NO_SIZE: Size = { height: 0, width: 0 };

/** The room left around what a container holds. */
const CONTAINER_PADDING = 14;
const ROOT_PADDING = 10;
/** How far the arrow head reaches back along the line, and its half width. */
const TIP_LENGTH = 9;
const TIP_HALF_WIDTH = 4.2;
const CORNER_RADIUS = 7;
/** How far the line stops short of the arrow head's point. */
const TIP_INSET = 6;
/** The room between a container's header and what it holds. */
const HEADER_GAP = 22;
/** The size of an arrow label: a small monospace face in a pill. */
const LABEL_HEIGHT = 18;
const LABEL_CHARACTER = 6.4;
const LABEL_PADDING = 16;
/** The size of a container that holds nothing. */
const EMPTY_HEIGHT = 56;
const MINIMUM_HEIGHT = 60;

const SECOND_LAST = -2;
const TENTHS = 10;
const tenth = (value: number): number => Math.round(value * TENTHS) / TENTHS;

/** What {@link graphNode} needs to know about the whole diagram. */
interface Graph {
  /** The id of every item an arrow starts or ends at. */
  readonly ends: ReadonlySet<string>;
  readonly sizes: Sizes;
}

function graphNode(item: DiagramItem, graph: Graph): ElkNode {
  const { id } = item;
  const size = graph.sizes.get(id) ?? NO_SIZE;
  if (item.type === "node") {
    return { height: size.height, id, width: size.width };
  }
  const minimumWidth = size.width + CONTAINER_PADDING * 2;
  if (item.children.length === 0) {
    return { height: EMPTY_HEIGHT, id, width: minimumWidth };
  }
  const top = size.height + HEADER_GAP;
  const side = String(CONTAINER_PADDING);
  const isLinked = flatten(item.children).some((inner) =>
    graph.ends.has(inner.id),
  );
  return {
    children: item.children.map((child) => graphNode(child, graph)),
    id,
    layoutOptions: {
      ...SPACING,
      ...(isLinked ? {} : PACKED),
      "elk.nodeSize.constraints": "MINIMUM_SIZE",
      "elk.nodeSize.minimum": `(${String(minimumWidth)},${String(MINIMUM_HEIGHT)})`,
      "elk.padding": `[top=${String(top)},left=${side},bottom=${side},right=${side}]`,
    },
  };
}

function graphEdge(edge: DiagramEdge, index: number): ElkExtendedEdge {
  const { label } = edge;
  return {
    id: `e${String(index)}`,
    labels:
      label === undefined
        ? []
        : [
            {
              height: LABEL_HEIGHT,
              id: `l${String(index)}`,
              layoutOptions: { "elk.edgeLabels.inline": "true" },
              text: label,
              // An estimate: the text is not measured.
              width: label.length * LABEL_CHARACTER + LABEL_PADDING,
            },
          ],
    sources: [edge.from],
    targets: [edge.to],
  };
}

/**
 * The diagram as an ELK graph: layered, arrows at right angles, source
 * order kept
 */
function buildGraph(model: DiagramModel, sizes: Sizes): ElkNode {
  const padding = String(ROOT_PADDING);
  const graph: Graph = {
    ends: new Set(model.edges.flatMap((edge) => [edge.from, edge.to])),
    sizes,
  };
  return {
    children: model.items.map((item) => graphNode(item, graph)),
    edges: model.edges.map(graphEdge),
    id: ROOT,
    layoutOptions: {
      ...SPACING,
      "elk.algorithm": "layered",
      "elk.direction": model.direction === "right" ? "RIGHT" : "DOWN",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.hierarchyHandling": "INCLUDE_CHILDREN",
      "elk.layered.compaction.postCompaction.strategy": "EDGE_LENGTH",
      "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
      "elk.layered.mergeEdges": "true",
      "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
      "elk.padding": `[top=${padding},left=${padding},bottom=${padding},right=${padding}]`,
    },
  };
}

/** The boxes found so far, filled in by {@link place}. */
interface Placed {
  readonly absolute: Map<string, Box>;
  readonly boxes: Map<string, Box>;
  readonly direction: Direction;
}

/**
 * Records the box of everything inside `node`, and returns the node's size
 *
 * The engine leaves a spare layer after a container's last child, so each
 * container is closed up to what it holds, innermost first.
 */
function place(node: ElkNode, origin: ElkPoint, placed: Placed): Size {
  const children = node.children ?? [];
  let right = 0;
  let bottom = 0;
  for (const child of children) {
    const x = child.x ?? 0;
    const y = child.y ?? 0;
    const corner = { x: origin.x + x, y: origin.y + y };
    const size = place(child, corner, placed);
    placed.boxes.set(child.id, { h: size.height, w: size.width, x, y });
    placed.absolute.set(child.id, {
      h: size.height,
      w: size.width,
      ...corner,
    });
    right = Math.max(right, x + size.width);
    bottom = Math.max(bottom, y + size.height);
  }
  const width = node.width ?? 0;
  const height = node.height ?? 0;
  if (children.length === 0) {
    return { height, width };
  }
  const padding = node.id === ROOT ? ROOT_PADDING : CONTAINER_PADDING;
  return placed.direction === "right"
    ? { height, width: Math.min(width, right + padding) }
    : { height: Math.min(height, bottom + padding), width };
}

/** A line through `points`, its corners rounded. */
function roundedPath(points: readonly ElkPoint[]): string {
  const [first] = points;
  const last = points.at(-1);
  if (first === undefined || last === undefined) {
    return "";
  }
  const parts = [`M${String(first.x)},${String(first.y)}`];
  for (let index = 1; index < points.length - 1; index += 1) {
    const before = points[index - 1] ?? first;
    const corner = points[index] ?? first;
    const after = points[index + 1] ?? last;
    const into = Math.hypot(corner.x - before.x, corner.y - before.y) || 1;
    const out = Math.hypot(after.x - corner.x, after.y - corner.y) || 1;
    const radius = Math.min(CORNER_RADIUS, into / 2, out / 2);
    const startX = corner.x - ((corner.x - before.x) / into) * radius;
    const startY = corner.y - ((corner.y - before.y) / into) * radius;
    const endX = corner.x + ((after.x - corner.x) / out) * radius;
    const endY = corner.y + ((after.y - corner.y) / out) * radius;
    parts.push(
      `L${String(startX)},${String(startY)}`,
      `Q${String(corner.x)},${String(corner.y)} ${String(endX)},${String(endY)}`,
    );
  }
  parts.push(`L${String(last.x)},${String(last.y)}`);
  return parts.join(" ");
}

/** The line and arrow head of an edge that runs through `points`. */
function arrowOf(points: readonly ElkPoint[]): Pick<LaidEdge, "path" | "tip"> {
  const end = points.at(-1);
  const before = points.at(SECOND_LAST);
  if (end === undefined || before === undefined) {
    return { path: "", tip: "" };
  }
  const length = Math.hypot(end.x - before.x, end.y - before.y) || 1;
  const alongX = (end.x - before.x) / length;
  const alongY = (end.y - before.y) / length;
  const backX = end.x - alongX * TIP_LENGTH;
  const backY = end.y - alongY * TIP_LENGTH;
  const tip = [
    end.x,
    end.y,
    backX - alongY * TIP_HALF_WIDTH,
    backY + alongX * TIP_HALF_WIDTH,
    backX + alongY * TIP_HALF_WIDTH,
    backY - alongX * TIP_HALF_WIDTH,
  ]
    .map((value) => String(tenth(value)))
    .join(" ");
  // The line stops inside the head, so its square end does not show.
  const line = [
    ...points.slice(0, -1),
    { x: end.x - alongX * TIP_INSET, y: end.y - alongY * TIP_INSET },
  ];
  return { path: roundedPath(line), tip };
}

function laidEdge(
  routed: ElkExtendedEdge,
  model: DiagramModel,
  absolute: ReadonlyMap<string, Box>,
): LaidEdge[] {
  const index = Number(routed.id.slice(1));
  const edge = model.edges[index];
  const [section] = routed.sections ?? [];
  if (edge === undefined || section === undefined) {
    return [];
  }
  // The points are measured from the container the engine put the edge in.
  const origin = absolute.get(routed.container ?? ROOT) ?? { x: 0, y: 0 };
  const points = [
    section.startPoint,
    ...(section.bendPoints ?? []),
    section.endPoint,
  ].map((point) => ({
    x: tenth(point.x + origin.x),
    y: tenth(point.y + origin.y),
  }));
  const [label] = routed.labels ?? [];
  return [
    {
      ...arrowOf(points),
      edge,
      index,
      label:
        label === undefined
          ? undefined
          : {
              x: (label.x ?? 0) + origin.x + (label.width ?? 0) / 2,
              y: (label.y ?? 0) + origin.y + (label.height ?? 0) / 2,
            },
    },
  ];
}

/**
 * The engine's answer as boxes and arrows
 *
 * @param result - What ELK returned for the graph of {@link buildGraph}.
 * @param model - The model the graph was built from.
 */
function convert(result: ElkNode, model: DiagramModel): Layout {
  const placed: Placed = {
    absolute: new Map(),
    boxes: new Map(),
    direction: model.direction,
  };
  const size = place(result, { x: 0, y: 0 }, placed);
  return {
    absolute: placed.absolute,
    boxes: placed.boxes,
    edges: (result.edges ?? []).flatMap((routed) =>
      laidEdge(routed, model, placed.absolute),
    ),
    height: Math.ceil(size.height),
    width: Math.ceil(size.width),
  };
}

export { buildGraph, convert };
export type { Box, LaidEdge, Layout, Size, Sizes };
