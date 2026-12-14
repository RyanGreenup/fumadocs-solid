import type { LaidEdge, Layout } from "../layout";

import { element, svg } from "./dom";

/* The arrows of a laid out diagram: an SVG of lines and heads, and labels. */

/** The elements that draw one arrow. */
interface Arrow {
  readonly edge: LaidEdge["edge"];
  /** The line, the head and, when there is one, the label. */
  readonly parts: readonly Element[];
  readonly line: SVGElement;
}

interface Arrows {
  readonly arrows: readonly Arrow[];
  /** The SVG and the labels, to put in the canvas. */
  readonly nodes: readonly Element[];
}

function drawArrow(laid: LaidEdge): { arrow: Arrow; group: SVGElement } {
  const { edge } = laid;
  const line = svg("path", {
    class: edge.dashed ? "dg-edge dg-dashed" : "dg-edge",
    d: laid.path,
  });
  const tip = svg("polygon", { class: "dg-tip", points: laid.tip });
  const group = svg(
    "g",
    edge.tone === undefined ? {} : { "data-tone": edge.tone },
    [line, tip],
  );
  const parts: Element[] = [line, tip];
  if (laid.label !== undefined && edge.label !== undefined) {
    const label = element("span", "dg-edge-label", edge.label);
    if (edge.tone !== undefined) {
      label.dataset["tone"] = edge.tone;
    }
    label.style.left = `${String(laid.label.x)}px`;
    label.style.top = `${String(laid.label.y)}px`;
    parts.push(label);
  }
  return { arrow: { edge, line, parts }, group };
}

/** Draws every arrow of the layout. */
function drawArrows(layout: Layout): Arrows {
  const drawn = layout.edges.map(drawArrow);
  const arrows = drawn.map((each) => each.arrow);
  return {
    arrows,
    nodes: [
      svg(
        "svg",
        { "aria-hidden": "true", class: "dg-arrows" },
        drawn.map((each) => each.group),
      ),
      ...arrows.flatMap((arrow) => arrow.parts.slice(2)),
    ],
  };
}

export { drawArrows };
export type { Arrow, Arrows };
