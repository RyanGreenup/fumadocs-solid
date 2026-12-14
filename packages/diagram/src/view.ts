import type { Layout, Size } from "./layout";
import type { DiagramModel } from "./model";
import type { Arrow } from "./view/arrows";
import type { LayoutEngine } from "./view/engine";
import type { Figure } from "./view/figure";

import { buildGraph, convert } from "./layout";
import { drawArrows } from "./view/arrows";
import { peekCard, sheet } from "./view/details";
import { element } from "./view/dom";
import { layoutWithElk } from "./view/engine";
import { buildFigure } from "./view/figure";

/*
 * Draws a diagram model into the DOM. The boxes are built and measured
 * first, the ELK engine works out where they go, and then the arrows are
 * drawn and the figure becomes interactive.
 */

interface MountOptions {
  /**
   * Whether selecting an item opens its detail dialog. Defaults to `true`.
   * An editor that reveals the source on a click turns it off.
   */
  readonly details?: boolean;
  /** Lays out the graph. Defaults to ELK, loaded on first use. */
  readonly engine?: LayoutEngine;
  /** The size of a box. Defaults to its size in the page. */
  readonly measure?: (box: HTMLElement) => Size;
}

/** A mounted diagram: its DOM, and what the reader is doing with it. */
interface View {
  arrows: readonly Arrow[];
  readonly figure: Figure;
  /** The id of the item with keyboard focus. */
  focus: string | undefined;
  /** The id of the thing under the mouse. */
  hover: string | undefined;
  isDisposed: boolean;
  layout: Layout | undefined;
  readonly model: DiagramModel;
  /** Whether the diagram is scaled to fit its frame or shown at full size. */
  mode: "fit" | "full";
  /** The id of the item shown in the dialog. */
  open: string | undefined;
  peek: HTMLElement | undefined;
}

/** The room the frame's padding takes from its width. */
const FRAME_PADDING = 16;
/** Below this scale a fitted diagram is too small to read. */
const READABLE_SCALE = 0.6;
/** At this scale or above, the diagram fits and needs no zoom buttons. */
const FITS = 0.999;
/** About one frame: long enough for an editor to place its widget. */
const PLACEMENT_WAIT = 16;

const px = (value: number): string => `${String(value)}px`;

/** The item to trace and its neighbours, when there is something to trace. */
function relatedTo(
  view: View,
  hot: string | undefined,
): Set<string> | undefined {
  if (hot === undefined || view.layout === undefined) {
    return undefined;
  }
  const related = new Set([hot]);
  for (const edge of view.model.edges) {
    if (edge.from === hot) {
      related.add(edge.to);
    }
    if (edge.to === hot) {
      related.add(edge.from);
    }
  }
  const isNode = view.figure.entries.get(hot)?.item.type === "node";
  return related.size > 1 || isNode ? related : undefined;
}

/** Shows the hover card of the thing under the mouse, if there is one. */
function refreshPeek(view: View): void {
  view.peek?.remove();
  view.peek = undefined;
  const entry =
    view.hover === undefined || view.open !== undefined
      ? undefined
      : view.figure.entries.get(view.hover);
  if (entry?.item.type !== "node" || view.layout === undefined) {
    return;
  }
  view.peek = peekCard(entry.item, view.layout);
  if (view.peek !== undefined) {
    view.figure.canvas.append(view.peek);
  }
}

/**
 * Marks what the reader is looking at
 *
 * The item that is open, under the mouse or focused is lit, with the arrows
 * that touch it; everything it does not talk to is dimmed.
 */
function refresh(view: View): void {
  const hot = view.open ?? view.hover ?? view.focus;
  const related = relatedTo(view, hot);
  for (const [id, entry] of view.figure.entries) {
    if (entry.item.type === "node") {
      entry.element.classList.toggle("dg-on", hot === id);
      entry.element.classList.toggle(
        "dg-dim",
        related !== undefined && !related.has(id),
      );
    }
  }
  for (const arrow of view.arrows) {
    const touches =
      related !== undefined &&
      (arrow.edge.from === hot || arrow.edge.to === hot);
    arrow.line.classList.toggle("dg-on", touches);
    for (const part of arrow.parts) {
      part.classList.toggle("dg-dim", related !== undefined && !touches);
    }
  }
  refreshPeek(view);
}

/** Scales the canvas to the frame, or shows it at full size. */
function applyScale(view: View): void {
  const { figure, layout } = view;
  if (layout === undefined) {
    return;
  }
  const room = figure.frame.clientWidth - FRAME_PADDING;
  const fit = room > 0 ? Math.min(1, room / layout.width) : 1;
  const scale = view.mode === "fit" ? fit : 1;
  figure.zoom.group.hidden = fit >= FITS;
  figure.zoom.fit.setAttribute("aria-pressed", String(view.mode === "fit"));
  figure.zoom.full.setAttribute("aria-pressed", String(view.mode === "full"));
  figure.sizer.style.width = px(layout.width * scale);
  figure.sizer.style.height = px(layout.height * scale);
  figure.canvas.style.transform = `scale(${String(scale)})`;
}

/** Puts every box where the layout says. */
function positionBoxes(view: View, layout: Layout): void {
  for (const [id, entry] of view.figure.entries) {
    const box = layout.boxes.get(id);
    if (box !== undefined) {
      entry.element.style.left = px(box.x);
      entry.element.style.top = px(box.y);
      if (entry.item.type !== "node") {
        entry.element.style.width = px(box.w);
        entry.element.style.height = px(box.h);
      }
    }
  }
}

/** Shows the laid out diagram: boxes in place, arrows drawn. */
function applyLayout(view: View, layout: Layout): void {
  const { canvas, frame } = view.figure;
  positionBoxes(view, layout);
  canvas.style.width = px(layout.width);
  canvas.style.height = px(layout.height);
  canvas.classList.remove("dg-pre");
  const drawn = drawArrows(layout);
  canvas.append(...drawn.nodes);
  view.arrows = drawn.arrows;
  view.layout = layout;
  // A diagram scaled far down cannot be read: open it at full size, on its
  // middle, and leave Fit as the overview.
  const room = frame.clientWidth - FRAME_PADDING;
  const isCramped = room > 0 && room / layout.width < READABLE_SCALE;
  view.mode = isCramped ? "full" : "fit";
  applyScale(view);
  if (isCramped) {
    frame.scrollLeft = (layout.width - room) / 2;
  }
  refresh(view);
}

/** Closes the detail dialog. */
function closeSheet(view: View): void {
  const { dialog } = view.figure;
  view.open = undefined;
  if (dialog.open) {
    dialog.close();
  }
  refresh(view);
}

/** Shows an item in the detail dialog. */
function openSheet(view: View, id: string): void {
  const { dialog, entries } = view.figure;
  const entry = entries.get(id);
  if (entry === undefined) {
    return;
  }
  view.open = id;
  dialog.replaceChildren(
    sheet(entry.item, {
      close: () => {
        closeSheet(view);
      },
      entries,
      model: view.model,
      open: (next) => {
        openSheet(view, next);
      },
    }),
  );
  // A browser shows it as a modal; elsewhere it is shown in place.
  if (!dialog.open && typeof dialog.showModal === "function") {
    dialog.showModal();
  }
  dialog.setAttribute("open", "");
  refresh(view);
}

/** Lights up a thing while the mouse or the keyboard focus is on it. */
function listenToThing(view: View, id: string, box: HTMLElement): void {
  box.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      view.hover = id;
      refresh(view);
    }
  });
  box.addEventListener("pointerleave", () => {
    view.hover = undefined;
    refresh(view);
  });
  box.addEventListener("focus", () => {
    view.focus = id;
    refresh(view);
  });
  box.addEventListener("blur", () => {
    view.focus = undefined;
    refresh(view);
  });
}

/** Wires up the boxes, the dialog and the zoom buttons. */
function listen(view: View, hasDetails: boolean): void {
  const { dialog, entries, zoom } = view.figure;
  for (const [id, entry] of entries) {
    if (hasDetails) {
      entry.head.addEventListener("click", () => {
        openSheet(view, id);
      });
    }
    if (entry.item.type === "node") {
      listenToThing(view, id, entry.element);
    }
  }
  dialog.addEventListener("close", () => {
    view.open = undefined;
    refresh(view);
  });
  // A click on the dialog itself, not its contents, is a click on the backdrop.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeSheet(view);
    }
  });
  for (const [mode, control] of [
    ["fit", zoom.fit],
    ["full", zoom.full],
  ] as const) {
    control.addEventListener("click", () => {
      view.mode = mode;
      applyScale(view);
    });
  }
}

/** How long to wait for web fonts before measuring with what is there. */
const FONT_WAIT = 1500;

/**
 * Waits until the boxes can be measured: the fonts are loaded, and the
 * figure is in the page
 */
async function untilMeasurable(root: HTMLElement): Promise<void> {
  const timeout = Promise.withResolvers<undefined>();
  const timer = setTimeout(timeout.resolve, FONT_WAIT);
  await Promise.race([document.fonts?.ready, timeout.promise]);
  clearTimeout(timer);
  if (!root.isConnected) {
    // An editor builds its widgets before it puts them in the page.
    const frame = Promise.withResolvers<undefined>();
    setTimeout(frame.resolve, PLACEMENT_WAIT);
    await frame.promise;
  }
}

const pageSize = (box: HTMLElement): Size => ({
  height: box.offsetHeight,
  width: box.offsetWidth,
});

/** Measures the boxes, asks the engine where they go, and draws the result. */
async function layOut(view: View, options: MountOptions): Promise<void> {
  const { figure, model } = view;
  await untilMeasurable(figure.root);
  if (view.isDisposed) {
    return;
  }
  const measure = options.measure ?? pageSize;
  const sizes = new Map(
    [...figure.entries].map(([id, entry]) => [id, measure(entry.head)]),
  );
  const engine = options.engine ?? layoutWithElk;
  const result = await engine(buildGraph(model, sizes));
  if (!view.isDisposed) {
    applyLayout(view, convert(result, model));
  }
}

/** Says under the figure that the layout failed, and why. */
function reportFailure(view: View, error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error);
  view.figure.warnings.append(
    element("p", "dg-warning", `The diagram could not be laid out: ${reason}`),
  );
}

/**
 * Draws a diagram into `host`, in place of whatever `host` holds
 *
 * The figure appears at once with its title and legend; the boxes and
 * arrows follow when the layout is ready. The diagram needs the styles in
 * `css/diagram.css`.
 *
 * @returns A function that stops the view and removes the figure.
 */
function mountDiagram(
  host: HTMLElement,
  model: DiagramModel,
  options: MountOptions = {},
): () => void {
  const view: View = {
    arrows: [],
    figure: buildFigure(model),
    focus: undefined,
    hover: undefined,
    isDisposed: false,
    layout: undefined,
    mode: "fit",
    model,
    open: undefined,
    peek: undefined,
  };
  host.replaceChildren(view.figure.root);
  listen(view, options.details ?? true);
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(() => {
          applyScale(view);
        });
  observer?.observe(view.figure.frame);
  layOut(view, options).catch((error: unknown) => {
    reportFailure(view, error);
  });
  return () => {
    view.isDisposed = true;
    observer?.disconnect();
    view.figure.root.remove();
  };
}

export { mountDiagram };
export type { MountOptions };
export type { LayoutEngine } from "./view/engine";
