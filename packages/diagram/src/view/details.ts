import type { Layout } from "../layout";
import type { DiagramItem, DiagramModel } from "../model";
import type { Entry } from "./figure";

import { badges, button, code, element, eyebrow, prose } from "./dom";

/* The hover card of a thing, and the detail dialog of any item. */

const PEEK_WIDTH = 270;
/** The width of a card that shows code, so a line of code fits. */
const CODE_PEEK_WIDTH = 480;
/** The least room between the card and the edge of the diagram. */
const PEEK_MARGIN = 4;
/** The gap between the card and its box. */
const PEEK_GAP = 8;
/** The room under a box that the card needs to open below it. */
const PEEK_ROOM = 150;
/** The same, for a card that shows code (see `.dg-peek-code` in the CSS). */
const CODE_PEEK_ROOM = 330;

/** The card shown beside the thing under the mouse. */
function peekCard(item: DiagramItem, layout: Layout): HTMLElement | undefined {
  const box = layout.absolute.get(item.id);
  if (box === undefined) {
    return undefined;
  }
  const hasCode = item.code !== undefined;
  const card = element("div", hasCode ? "dg-peek dg-peek-wide" : "dg-peek", [
    eyebrow(item),
    element("b", "", item.label),
    prose(item, "dg-peek-prose") ??
      (item.detail === undefined
        ? undefined
        : element("p", "dg-peek-prose", item.detail)),
    code(item, "dg-peek-code"),
    badges(item),
    element("small", "", "Select for details and connections"),
  ]);
  card.dataset["tone"] = item.tone ?? "grey";
  const width = hasCode ? CODE_PEEK_WIDTH : PEEK_WIDTH;
  const centred = box.x + (box.w - width) / 2;
  const left = Math.max(
    PEEK_MARGIN,
    Math.min(centred, layout.width - width - PEEK_MARGIN),
  );
  card.style.left = `${String(left)}px`;
  // Below the box when there is room, otherwise above it.
  const room = hasCode ? CODE_PEEK_ROOM : PEEK_ROOM;
  if (box.y + box.h + room < layout.height) {
    card.style.top = `${String(box.y + box.h + PEEK_GAP)}px`;
  } else {
    card.style.top = `${String(box.y - PEEK_GAP)}px`;
    card.style.transform = "translateY(-100%)";
  }
  return card;
}

/** A row of the dialog that leads to another item. */
interface Link {
  readonly id: string;
  readonly note: string | undefined;
}

/** What the dialog needs to know and do. */
interface SheetContext {
  readonly close: () => void;
  readonly entries: ReadonlyMap<string, Entry>;
  readonly model: DiagramModel;
  /** Shows another item in the dialog. */
  readonly open: (id: string) => void;
}

function linkList(
  title: string,
  links: readonly Link[],
  context: SheetContext,
): HTMLElement | undefined {
  if (links.length === 0) {
    return undefined;
  }
  const rows = links.map((link) => {
    const row = button("dg-link", [
      element("span", "", context.entries.get(link.id)?.item.label ?? link.id),
      link.note === undefined ? undefined : element("em", "", link.note),
    ]);
    row.addEventListener("click", () => {
      context.open(link.id);
    });
    return element("li", "", [row]);
  });
  return element("div", "", [
    element("h3", "", title),
    element("ul", "", rows),
  ]);
}

function facts(item: DiagramItem): HTMLElement | undefined {
  if (item.facts.length === 0) {
    return undefined;
  }
  const rows = item.facts.flatMap(([name, value]) => [
    element("dt", "", name),
    element("dd", "", value),
  ]);
  return element("dl", "", rows);
}

/**
 * The contents of the detail dialog for one item: what it is, its notes and
 * badges, and what it receives from, sends to and contains
 */
function sheet(item: DiagramItem, context: SheetContext): HTMLElement {
  const { edges } = context.model;
  const close = button("dg-sheet-close", "Close");
  close.addEventListener("click", context.close);
  const name = element("div", "", [
    eyebrow(item),
    element("h2", "", item.label),
  ]);
  const body = element("div", "dg-sheet-body", [
    element("div", "dg-sheet-top", [name, close]),
    item.detail === undefined
      ? undefined
      : element("p", "dg-sheet-detail", item.detail),
    badges(item),
    item.type === "node" ? prose(item, "dg-sheet-prose") : undefined,
    code(item, "dg-sheet-code"),
    facts(item),
    linkList(
      "Receives from",
      edges
        .filter((edge) => edge.to === item.id)
        .map((edge) => ({ id: edge.from, note: edge.label })),
      context,
    ),
    linkList(
      "Sends to",
      edges
        .filter((edge) => edge.from === item.id)
        .map((edge) => ({ id: edge.to, note: edge.label })),
      context,
    ),
    linkList(
      "Contains",
      item.children.map((child) => ({ id: child.id, note: child.kind })),
      context,
    ),
  ]);
  body.dataset["tone"] = item.tone ?? "grey";
  return body;
}

export { peekCard, sheet };
export type { SheetContext };
