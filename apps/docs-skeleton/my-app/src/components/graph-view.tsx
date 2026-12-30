import type { JSX } from "@solidjs/web";

import { useRouter } from "fumadocs-ui/framework";
import { useTheme } from "fumadocs-ui/provider/color-scheme";
import { createEffect, For } from "solid-js";

import type { Graph, GraphDrawing } from "./graph-canvas";

export type { Graph, Link, Node, NodeType } from "./graph-canvas";

export interface GraphViewProps {
  graph: Graph;
}

/** A graph of pages and the links between them, which opens a clicked page. */
export function GraphView(props: GraphViewProps): JSX.Element {
  let canvas!: HTMLDivElement;
  const router = useRouter();
  const theme = useTheme();
  let drawing!: GraphDrawing | undefined;

  createEffect(
    () => theme.resolvedTheme,
    (scheme) => {
      if (scheme) {
        drawing?.repaint();
      }
    },
  );

  createEffect(
    () => props.graph,
    (graph) => {
      let disposed = false;
      const draw = async (): Promise<void> => {
        const { drawGraph } = await import("./graph-canvas");
        if (!disposed) {
          drawing = drawGraph(canvas, graph, (node) => {
            router.push(node.url);
          });
        }
      };
      draw().catch(reportError);
      return () => {
        disposed = true;
        drawing?.destroy();
        drawing = undefined;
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
