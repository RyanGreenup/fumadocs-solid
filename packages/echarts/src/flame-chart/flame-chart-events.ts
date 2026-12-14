import type { ECElementEvent, EChartsType } from "echarts/core";

import type { FlameBarEvent, FlameRect } from "./types";

/** What a flame chart does with the pointer events of its canvas. */
interface FlameListeners {
  /** The bar behind a series item. */
  rectAt: (dataIndex: number) => FlameRect | undefined;
  onBarClick: (event: FlameBarEvent) => void;
  onBarHover: (event: FlameBarEvent) => void;
  onBarLeave: () => void;
  /** A click on the canvas that hit no bar. */
  onBackgroundClick: () => void;
}

interface Point {
  clientX: number;
  clientY: number;
}

// The pointer position of the browser event behind an ECharts event
const pointOf = (params: Readonly<ECElementEvent>): Point | undefined => {
  const native: unknown = params.event?.event;
  if (native instanceof MouseEvent) {
    return { clientX: native.clientX, clientY: native.clientY };
  }
  return undefined;
};

const toBarEvent = (
  params: Readonly<ECElementEvent>,
  listeners: Readonly<FlameListeners>,
): FlameBarEvent | undefined => {
  const rect = listeners.rectAt(params.dataIndex);
  const point = pointOf(params);
  if (rect === undefined || point === undefined) {
    return undefined;
  }
  return { ...point, item: rect.item, label: rect.label };
};

/**
 * Wires the pointer events of a flame chart's canvas. The host reports a
 * series click without the pointer position, which a menu or a tooltip
 * needs, so the events are read from the instance.
 */
function attachFlameListeners(
  instance: EChartsType,
  listeners: Readonly<FlameListeners>,
): void {
  instance.on("click", "series", (params: ECElementEvent) => {
    const event = toBarEvent(params, listeners);
    if (event !== undefined) {
      listeners.onBarClick(event);
    }
  });
  instance.on("mousemove", "series", (params: ECElementEvent) => {
    const event = toBarEvent(params, listeners);
    if (event !== undefined) {
      listeners.onBarHover(event);
    }
  });
  instance.on("mouseout", "series", () => {
    listeners.onBarLeave();
  });
  const zrender = instance.getZr();
  zrender.on("globalout", () => {
    listeners.onBarLeave();
  });
  zrender.on("click", (event) => {
    if (event.target === undefined) {
      listeners.onBackgroundClick();
    }
  });
}

export { attachFlameListeners };
export type { FlameListeners };
