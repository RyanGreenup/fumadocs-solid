import type { SimulationLinkDatum } from "d3-force";
import type { LinkObject, NodeObject } from "force-graph";

import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceX,
  forceY,
} from "d3-force";
import ForceGraph from "force-graph";

interface Graph {
  links: Link[];
  nodes: Node[];
}

interface NodeType {
  text: string;
  description?: string;
  url: string;
}

type Node = NodeObject & NodeType;
type Link = LinkObject<Node>;

interface GraphDrawing {
  /** Draws again with the colours that the page has now. */
  repaint: () => void;
  destroy: () => void;
}

interface Palette {
  primary: string;
  link: string;
  background: string;
  text: string;
  font: string;
}

interface Scene {
  /** The hovered page and the pages it reaches. */
  active: Set<Node>;
  degree: Map<unknown, number>;
  hovered: Node | undefined;
  palette: Palette;
  /** Whether the layout runs down a narrow column. */
  portrait: boolean;
}

type Paint = (
  node: Node,
  context: CanvasRenderingContext2D,
  scale: number,
) => void;

function readPalette(canvas: HTMLElement): Palette {
  const style = getComputedStyle(canvas);
  const muted = style.getPropertyValue("--color-fd-muted-foreground");
  return {
    primary: style.getPropertyValue("--color-fd-primary"),
    link: `color-mix(in oklab, ${muted} 50%, transparent)`,
    background: style.backgroundColor,
    text: style.color,
    font: style.fontFamily,
  };
}

/** The simulation writes coordinates and replaces link IDs with node references, so it gets a copy. */
function copyOf(graph: Graph): Graph {
  return {
    nodes: graph.nodes.map(({ id, url, text, description }): Node => ({
      id,
      url,
      text,
      description,
    })),
    links: graph.links.map(({ source, target }) => ({
      source: typeof source === "object" ? source.id : source,
      target: typeof target === "object" ? target.id : target,
    })),
  };
}

function countLinks(links: Link[]): Scene["degree"] {
  const degree: Scene["degree"] = new Map();
  for (const id of links.flatMap((link) => [link.source, link.target])) {
    degree.set(id, (degree.get(id) ?? 0) + 1);
  }
  return degree;
}

/** A page with more connections draws as a larger dot. */
function radiusOf({ degree }: Scene, node: Node): number {
  return 3 + Math.min(degree.get(node.id) ?? 0, 6) * 0.6;
}

function linkColor(scene: Scene): (link: Link) => string {
  const { hovered } = scene;
  return (link) =>
    hovered && (link.source === hovered || link.target === hovered)
      ? scene.palette.primary
      : scene.palette.link;
}

function tooltipOf(node: Node): HTMLElement {
  const tooltip = document.createElement("div");
  tooltip.className =
    "bg-fd-popover text-fd-popover-foreground p-2 border rounded-xl shadow-(--shadow-popup) text-sm max-w-xs";
  tooltip.textContent = node.description ?? "No description";
  return tooltip;
}

function paintNode(scene: Scene): Paint {
  return (node, context, scale) => {
    const { active, palette, portrait } = scene;
    const { x = 0, y = 0 } = node;
    // While one page is hovered, the pages it does not reach fade back.
    context.globalAlpha = active.size > 0 && !active.has(node) ? 0.35 : 1;
    context.beginPath();
    context.arc(x, y, radiusOf(scene, node), 0, 2 * Math.PI);
    context.fillStyle = palette.primary;
    context.fill();
    context.lineWidth = 2 / scale;
    context.strokeStyle = palette.background;
    context.stroke();
    context.font = `500 ${13 / scale}px ${palette.font}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const offset = radiusOf(scene, node) + 11 / scale;
    const labelY = y + (portrait && x < 0 ? -offset : offset);
    context.lineWidth = 4 / scale;
    context.strokeText(node.text, x, labelY);
    context.fillStyle = palette.text;
    context.fillText(node.text, x, labelY);
    context.globalAlpha = 1;
  };
}

/** The node, and the nodes that a link joins to it. */
function neighbours(node: Node, links: Link[]): Node[] {
  const found = [node];
  for (const { source, target } of links) {
    if (source === node && typeof target === "object") {
      found.push(target);
    }
    if (target === node && typeof source === "object") {
      found.push(source);
    }
  }
  return found;
}

function createGraph(
  canvas: HTMLElement,
  scene: Scene,
  data: Graph,
): ForceGraph<Node, Link> {
  return (
    new ForceGraph<Node, Link>(canvas)
      .d3Force(
        "link",
        forceLink<Node, SimulationLinkDatum<Node>>()
          .id((node) => node.id ?? node.url)
          .distance(90),
      )
      .d3Force("charge", forceManyBody<Node>().strength(-320))
      .d3Force("collision", forceCollide<Node>(34))
      // Start with a wide layout. The resize observer turns it for narrow columns.
      .d3Force("flatten", forceY<Node>(0).strength(0.22))
      .warmupTicks(120)
      .graphData(data)
      .nodeLabel((node) => tooltipOf(node))
      .nodeCanvasObject(paintNode(scene))
      .nodePointerAreaPaint((node, color, context) => {
        const { x = 0, y = 0 } = node;
        context.beginPath();
        context.arc(x, y, radiusOf(scene, node) + 6, 0, 2 * Math.PI);
        context.fillStyle = color;
        context.fill();
      })
      .linkWidth(1.5)
      .linkColor(linkColor(scene))
  );
}

/** Fits the graph to its box, and turns the layout when the box becomes narrow or wide. */
function fit(
  canvas: HTMLElement,
  scene: Scene,
  graph: ForceGraph<Node, Link>,
): void {
  const { clientWidth: width, clientHeight: height } = canvas;
  const narrow = width < height * 1.25;
  if (scene.portrait !== narrow) {
    scene.portrait = narrow;
    const flatten = narrow ? forceX : forceY;
    graph.d3Force("flatten", flatten<Node>(0).strength(0.22));
    for (const node of graph.graphData().nodes) {
      const { x, y, vx, vy } = node;
      Object.assign(node, { x: y, y: x, vx: vy, vy: vx });
    }
  }
  graph.width(width).height(height);
  graph.zoomToFit(0, 44);
}

/** Draws the graph on `canvas`, and calls `onOpen` for a clicked page. */
function drawGraph(
  canvas: HTMLElement,
  data: Graph,
  onOpen: (node: Node) => void,
): GraphDrawing {
  const copy = copyOf(data);
  const scene: Scene = {
    active: new Set(),
    degree: countLinks(copy.links),
    hovered: undefined,
    palette: readPalette(canvas),
    portrait: false,
  };
  const graph = createGraph(canvas, scene, copy);
  graph.onNodeClick((node) => {
    onOpen(node);
  });
  graph.onNodeHover((node) => {
    scene.hovered = node ?? undefined;
    scene.active = new Set(
      node ? neighbours(node, graph.graphData().links) : [],
    );
    graph.linkColor(linkColor(scene));
  });

  const resize = new ResizeObserver(() => {
    fit(canvas, scene, graph);
  });
  // The first resize can precede the simulation's initial node positions.
  let positioned = false;
  graph.onEngineTick(() => {
    if (!positioned) {
      positioned = true;
      resize.observe(canvas);
    }
  });

  return {
    repaint: () => {
      scene.palette = readPalette(canvas);
      // A fresh accessor invalidates a settled canvas without restarting the simulation.
      graph.linkColor(linkColor(scene));
    },
    destroy: () => {
      resize.disconnect();
      graph.pauseAnimation();
      graph.graphData({ nodes: [], links: [] });
      canvas.replaceChildren();
    },
  };
}

export type { Graph, NodeType, Node, Link, GraphDrawing };
export { drawGraph };
