import type { LinkObject, NodeObject } from "force-graph";

import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceX,
  forceY,
  type SimulationLinkDatum,
} from "d3-force";
import { useRouter } from "fumadocs-ui/framework";
import { useTheme } from "fumadocs-ui/provider/color-scheme";
import { createEffect, For } from "solid-js";

export interface Graph {
  links: Link[];
  nodes: Node[];
}

export interface NodeType {
  text: string;
  description?: string;
  url: string;
}

export type Node = NodeObject & NodeType;
export type Link = LinkObject<Node>;

export interface GraphViewProps {
  graph: Graph;
}

export function GraphView(props: GraphViewProps) {
  let canvas!: HTMLDivElement;
  const router = useRouter();
  const theme = useTheme();
  let repaint: (() => void) | undefined;

  createEffect(
    () => theme.resolvedTheme,
    (scheme) => {
      if (scheme) repaint?.();
    },
  );

  createEffect(
    () => props.graph,
    (data) => {
      let disposed = false;
      let destroy: (() => void) | undefined;
      void import("force-graph").then(({ default: ForceGraph }) => {
        if (disposed) return;
        // The simulation writes coordinates and replaces link IDs with node references.
        const nodes = data.nodes.map((node) => ({ ...node }));
        const links = data.links.map(({ source, target }) => ({
          source: typeof source === "object" ? source.id : source,
          target: typeof target === "object" ? target.id : target,
        }));
        const readPalette = () => {
          const style = getComputedStyle(canvas);
          const muted = style.getPropertyValue("--color-fd-muted-foreground");
          return {
            primary: style.getPropertyValue("--color-fd-primary"),
            link: `color-mix(in oklab, ${muted} 50%, transparent)`,
            background: style.backgroundColor,
            text: style.color,
            font: style.fontFamily,
          };
        };
        let palette = readPalette();
        let hovered: Node | null = null;
        const active = new Set<Node>();
        // A page with more connections draws as a larger dot.
        const degree = new Map<unknown, number>();
        for (const id of links.flatMap((link) => [link.source, link.target]))
          degree.set(id, (degree.get(id) ?? 0) + 1);
        const radius = (node: Node) =>
          3 + Math.min(degree.get(node.id) ?? 0, 6) * 0.6;
        const linkColor = (node: Node | null) => (link: Link) =>
          node && (link.source === node || link.target === node)
            ? palette.primary
            : palette.link;
        let portrait = false;
        const graph = new ForceGraph<Node, Link>(canvas)
          .d3Force(
            "link",
            forceLink<Node, SimulationLinkDatum<Node>>()
              .id((node) => node.id!)
              .distance(90),
          )
          .d3Force("charge", forceManyBody<Node>().strength(-320))
          .d3Force("collision", forceCollide<Node>(34))
          // Start with a wide layout. The resize observer turns it for narrow columns.
          .d3Force("flatten", forceY<Node>(0).strength(0.22))
          .warmupTicks(120)
          .graphData({ nodes, links })
          .nodeLabel((node) => {
            const tooltip = document.createElement("div");
            tooltip.className =
              "bg-fd-popover text-fd-popover-foreground p-2 border rounded-xl shadow-(--shadow-popup) text-sm max-w-xs";
            tooltip.textContent = node.description ?? "No description";
            return tooltip;
          })
          .nodeCanvasObject((node, ctx, scale) => {
            // While one page is hovered, the pages it does not reach fade back.
            ctx.globalAlpha = active.size > 0 && !active.has(node) ? 0.35 : 1;
            ctx.beginPath();
            ctx.arc(node.x!, node.y!, radius(node), 0, 2 * Math.PI);
            ctx.fillStyle = palette.primary;
            ctx.fill();
            ctx.lineWidth = 2 / scale;
            ctx.strokeStyle = palette.background;
            ctx.stroke();
            ctx.font = `500 ${13 / scale}px ${palette.font}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const offset = radius(node) + 11 / scale;
            const labelY =
              node.y! + (portrait && node.x! < 0 ? -offset : offset);
            ctx.lineWidth = 4 / scale;
            ctx.strokeText(node.text, node.x!, labelY);
            ctx.fillStyle = palette.text;
            ctx.fillText(node.text, node.x!, labelY);
            ctx.globalAlpha = 1;
          })
          .nodePointerAreaPaint((node, color, ctx) => {
            ctx.beginPath();
            ctx.arc(node.x!, node.y!, radius(node) + 6, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
          })
          .linkWidth(1.5)
          .linkColor(linkColor(hovered))
          .onNodeClick((node) => router.push(node.url))
          .onNodeHover((node) => {
            hovered = node;
            graph.linkColor(linkColor(node));
            active.clear();
            if (!node) return;
            active.add(node);
            for (const link of graph.graphData().links) {
              if (link.source === node && typeof link.target === "object")
                active.add(link.target);
              if (link.target === node && typeof link.source === "object")
                active.add(link.source);
            }
          });
        repaint = () => {
          palette = readPalette();
          // A fresh accessor invalidates a settled canvas without restarting the simulation.
          graph.linkColor(linkColor(hovered));
        };
        const resize = new ResizeObserver(() => {
          const width = canvas.clientWidth;
          const height = canvas.clientHeight;
          const narrow = width < height * 1.25;
          if (portrait !== narrow) {
            portrait = narrow;
            const flatten = portrait ? forceX : forceY;
            graph.d3Force("flatten", flatten<Node>(0).strength(0.22));
            for (const node of nodes) {
              [node.x, node.y] = [node.y, node.x];
              [node.vx, node.vy] = [node.vy, node.vx];
            }
          }
          graph.width(width).height(height);
          graph.zoomToFit(0, 44);
        });
        // The first resize can precede the simulation's initial node positions.
        let positioned = false;
        graph.onEngineTick(() => {
          if (positioned) return;
          positioned = true;
          resize.observe(canvas);
        });
        destroy = () => {
          resize.disconnect();
          graph._destructor();
          canvas.replaceChildren();
        };
      });
      return () => {
        disposed = true;
        repaint = undefined;
        destroy?.();
      };
    },
  );

  return (
    <figure class="not-prose relative my-6 overflow-hidden rounded-xl border bg-fd-card">
      <div
        ref={canvas}
        aria-hidden="true"
        // force-graph wraps the label in a dark box (unlayered CSS, hence !) and a <body> with the page background.
        class="fd-graph h-88 [&_.float-tooltip-kap]:bg-transparent! [&_.float-tooltip-kap]:p-0! [&_.float-tooltip-kap_body]:bg-transparent"
      />
      {/* The canvas is not reachable by keyboard or screen reader, so the same pages are listed as links. */}
      <figcaption class="flex flex-wrap gap-x-4 gap-y-1 border-t bg-fd-background px-4 py-2.5 text-sm">
        <For each={props.graph.nodes}>
          {(node) => (
            <a
              href={node.url}
              class="text-fd-muted-foreground hover:text-fd-primary"
            >
              {node.text}
            </a>
          )}
        </For>
      </figcaption>
    </figure>
  );
}
