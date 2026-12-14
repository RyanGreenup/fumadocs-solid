import type { EChartsType } from "echarts/core";

import type {
  ChartSelectionDeps,
  ChartSelectionEvent,
} from "../helpers/event-handlers";
import type { BarChartEventProps } from "./types";

import {
  handleSeriesClick,
  registerSelectionEvents,
} from "../helpers/event-handlers";

/** What the bar chart handlers read and write: selection state, row data and the change callback. */
interface BarChartHandlerDeps {
  activeBar: () =>
    | {
        dataIndex: number;
        seriesName: string;
      }
    | undefined;
  activeLegend: () => string | undefined;
  clearSelection: () => void;
  data: () => Record<string, unknown>[];

  onValueChange: () => ((value: BarChartEventProps) => void) | undefined;
  setActiveBar: (
    value:
      | {
          dataIndex: number;
          seriesName: string;
        }
      | undefined,
  ) => void;
  setActiveLegend: (value: string | undefined) => void;
}

/**
 * Maps the shared selection event to the bar chart event. The shared helper
 * only emits the "category" (legend) and "bar" (series click) event types.
 */
function toBarChartEvent(
  event: ChartSelectionEvent | undefined,
): BarChartEventProps {
  if (event === undefined) {
    return undefined;
  }
  const { eventType } = event;
  if (eventType === "category" || eventType === "bar") {
    return { ...event, eventType };
  }
  return undefined;
}

/** Wraps the `onValueChange` getter so the shared handlers can call it with a shared selection event. */
function adaptOnValueChange(
  getter: BarChartHandlerDeps["onValueChange"],
): ChartSelectionDeps["onValueChange"] {
  return (): ((value: ChartSelectionEvent | undefined) => void) | undefined => {
    const notify = getter();
    if (notify === undefined) {
      return undefined;
    }
    return (event: ChartSelectionEvent | undefined): void => {
      notify(toBarChartEvent(event));
    };
  };
}

/** Creates the init and series click handlers that report legend and bar selections to `onValueChange`. */
function createBarChartHandlers(deps: BarChartHandlerDeps): {
  handleInit: (instance: EChartsType) => void;
  handleSeriesClick: (event: { dataIndex: number; seriesName: string }) => void;
} {
  const selectionDeps: ChartSelectionDeps = {
    activeLegend: deps.activeLegend,
    activePoint: deps.activeBar,
    clearSelection: deps.clearSelection,
    onValueChange: adaptOnValueChange(deps.onValueChange),
    setActiveLegend: deps.setActiveLegend,
    setActivePoint: deps.setActiveBar,
  };
  return {
    handleInit: (instance: EChartsType) => {
      registerSelectionEvents(instance, selectionDeps);
    },
    handleSeriesClick: (event: { dataIndex: number; seriesName: string }) => {
      handleSeriesClick(event, { deps: selectionDeps, getData: deps.data });
    },
  };
}

export { createBarChartHandlers };
export type { BarChartHandlerDeps };
