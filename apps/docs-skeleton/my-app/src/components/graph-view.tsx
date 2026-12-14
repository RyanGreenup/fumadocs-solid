import type { LinkObject, NodeObject } from "force-graph";

import {
  forceCollide,
  forceLink,
  forceManyBody,
  type SimulationLinkDatum,
} from "d3-force";
import { useRouter } from "fumadocs-ui/framework";
import { createEffect } from "solid-js";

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
  let container!: HTMLDivElement;
  const router = useRouter();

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
        const style = getComputedStyle(container);
        const active = new Set<Node>();
        const linkColor = (hovered: Node | null) => (link: Link) =>
          hovered && (link.source === hovered || link.target === hovered)
            ? style.getPropertyValue("--color-fd-primary")
            : `color-mix(in oklab, ${style.getPropertyValue("--color-fd-muted-foreground")} 50%, transparent)`;
        const graph = new ForceGraph<Node, Link>(container)
          .d3Force(
            "link",
            forceLink<Node, SimulationLinkDatum<Node>>()
              .id((node) => node.id!)
              .distance(200),
          )
          .d3Force("charge", forceManyBody<Node>().strength(10))
          .d3Force("collision", forceCollide<Node>(60))
          .warmupTicks(60)
          .graphData({ nodes, links })
          .nodeLabel((node) => {
            const tooltip = document.createElement("div");
            tooltip.className =
              "bg-fd-popover text-fd-popover-foreground p-2 border rounded-xl shadow-lg text-sm max-w-xs";
            tooltip.textContent = node.description ?? "No description";
            return tooltip;
          })
          .nodeCanvasObject((node, ctx, scale) => {
            ctx.beginPath();
            ctx.arc(node.x!, node.y!, 5, 0, 2 * Math.PI);
            ctx.fillStyle = style.getPropertyValue(
              active.has(node)
                ? "--color-fd-primary"
                : "--color-fd-muted-foreground",
            );
            ctx.fill();
            ctx.font = `${14 / scale}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = style.color;
            ctx.fillText(node.text, node.x!, node.y! + 5 + 14 / scale);
          })
          .linkWidth(2)
          .linkColor(linkColor(null))
          .onNodeClick((node) => router.push(node.url))
          .onNodeHover((node) => {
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
        const resize = new ResizeObserver(() => {
          graph.width(container.clientWidth).height(container.clientHeight);
          graph.zoomToFit(0, 52);
        });
        resize.observe(container);
        destroy = () => {
          resize.disconnect();
          graph._destructor();
          container.replaceChildren();
        };
      });
      return () => {
        disposed = true;
        destroy?.();
      };
    },
  );

  return (
    <div
      ref={container}
      // force-graph wraps the label in a dark box (unlayered CSS, hence !) and a <body> with the page background
      class="relative border h-80 rounded-xl overflow-hidden bg-fd-background [&_.float-tooltip-kap]:bg-transparent! [&_.float-tooltip-kap]:p-0! [&_.float-tooltip-kap_body]:bg-transparent"
    />
  );
}
