import type { DiagramItem, DiagramModel } from "../model";

import { badges, button, element, icon } from "./dom";

/*
 * The figure before layout: every box and container is in the DOM, so it
 * can be measured, but nothing has a position yet.
 */

/** One item of the diagram and the elements that draw it. */
interface Entry {
  /** The element that is positioned: a thing's box, a container's section. */
  readonly element: HTMLElement;
  /** The button that opens its details: the box, or a container's header. */
  readonly head: HTMLButtonElement;
  readonly item: DiagramItem;
  /** The id of the container that holds it, if one does. */
  readonly parent: string | undefined;
}

/** The parts of the figure the view goes on to change. */
interface Figure {
  /** The layer that holds the boxes, arrows and hover card. */
  readonly canvas: HTMLElement;
  readonly dialog: HTMLDialogElement;
  readonly entries: ReadonlyMap<string, Entry>;
  /** The scrolling box around the diagram. */
  readonly frame: HTMLElement;
  readonly root: HTMLElement;
  /** Takes up the room the scaled canvas needs. */
  readonly sizer: HTMLElement;
  /** Where layout problems are reported. */
  readonly warnings: HTMLElement;
  /** The Fit and 100% buttons, hidden until the diagram is too wide. */
  readonly zoom: {
    readonly fit: HTMLButtonElement;
    readonly full: HTMLButtonElement;
    readonly group: HTMLElement;
  };
}

function nodeEntry(item: DiagramItem, parent: string | undefined): Entry {
  const box = button("dg-node", [
    element("span", "dg-node-head", [
      icon(item.icon),
      element("span", "dg-label", item.label),
    ]),
    item.detail === undefined
      ? undefined
      : element("span", "dg-detail", item.detail),
    badges(item),
  ]);
  box.dataset["tone"] = item.tone ?? "grey";
  box.dataset["shape"] = item.shape;
  if (item.status !== undefined) {
    box.dataset["status"] = item.status;
  }
  return { element: box, head: box, item, parent };
}

function groupEntry(item: DiagramItem, parent: string | undefined): Entry {
  const head = button("dg-group-head", [
    item.tag === undefined
      ? undefined
      : element("span", "dg-group-kind", item.tag),
    element("span", "dg-group-label", item.label),
    item.detail === undefined
      ? undefined
      : element("span", "dg-group-detail", item.detail),
    badges(item),
  ]);
  const section = element("section", `dg-group dg-${item.type}`, [head]);
  if (item.type === "zone" && item.tone !== undefined) {
    section.dataset["tone"] = item.tone;
  }
  return { element: section, head, item, parent };
}

/** Adds `items` to `container`, and everything they hold inside them. */
function addItems(
  items: readonly DiagramItem[],
  container: { readonly element: HTMLElement; readonly id: string | undefined },
  entries: Map<string, Entry>,
): void {
  for (const item of items) {
    const entry =
      item.type === "node"
        ? nodeEntry(item, container.id)
        : groupEntry(item, container.id);
    entries.set(item.id, entry);
    container.element.append(entry.element);
    addItems(item.children, { element: entry.element, id: item.id }, entries);
  }
}

function heading(model: DiagramModel): HTMLElement {
  return element("div", "", [
    model.title === undefined
      ? undefined
      : element("p", "dg-title", model.title),
    model.summary === undefined
      ? undefined
      : element("p", "dg-summary", model.summary),
  ]);
}

function legend(model: DiagramModel): HTMLElement | undefined {
  if (model.legend.length === 0) {
    return undefined;
  }
  return element(
    "div",
    "dg-legend",
    model.legend.map((entry) => {
      const item = element("span", "", [element("i", ""), entry.text]);
      item.dataset["tone"] = entry.tone;
      return item;
    }),
  );
}

function zoomButtons(): Figure["zoom"] {
  const fit = button("", "Fit");
  const full = button("", "100%");
  const group = element("div", "dg-zoom", [fit, full]);
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Zoom");
  group.hidden = true;
  return { fit, full, group };
}

/**
 * Builds the figure for a model, without positions
 *
 * The canvas is hidden (class `dg-pre`) but laid out by the browser, so the
 * boxes have their real sizes.
 */
function buildFigure(model: DiagramModel): Figure {
  const entries = new Map<string, Entry>();
  const canvas = element("div", "dg-canvas dg-pre");
  addItems(model.items, { element: canvas, id: undefined }, entries);
  const sizer = element("div", "dg-sizer", [canvas]);
  const frame = element("div", "dg-frame", [sizer]);
  const zoom = zoomButtons();
  const warnings = element(
    "div",
    "dg-warnings",
    model.warnings.map((warning) => element("p", "dg-warning", warning)),
  );
  warnings.setAttribute("role", "alert");
  const dialog = element("dialog", "dg-sheet");
  // `not-content` is the usual mark for "page typography stops here", so a
  // page stylesheet scoped that way leaves the diagram's layout alone.
  const root = element("figure", "dg-figure not-content", [
    element("div", "dg-head", [heading(model), zoom.group]),
    legend(model),
    frame,
    warnings,
    dialog,
  ]);
  return { canvas, dialog, entries, frame, root, sizer, warnings, zoom };
}

export { buildFigure };
export type { Entry, Figure };
