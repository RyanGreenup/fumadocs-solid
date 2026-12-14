import type { EChartsType } from "echarts/core";

import { readName } from "../core/echart-types";

/** The selection payload passed to `onValueChange` when a category or point is picked. */
interface ChartSelectionEvent {
  categoryClicked: string;
  eventType: string;
  [key: string]: unknown;
}

/** The state accessors and callbacks the selection handlers need from a chart. */
interface ChartSelectionDeps {
  activeLegend: () => string | undefined;
  activePoint: () => { seriesName: string; dataIndex: number } | undefined;
  clearSelection: () => void;

  onValueChange: () =>
    | ((value: ChartSelectionEvent | undefined) => void)
    | undefined;
  setActiveLegend: (val: string | undefined) => void;
  setActivePoint: (
    val: { seriesName: string; dataIndex: number } | undefined,
  ) => void;
}

/** Reads the legend entry name off a legend-select event payload. */
function extractLegendName(raw: unknown): string | undefined {
  return readName(raw);
}

function applyLegendSelection(
  category: string,
  deps: ChartSelectionDeps,
): void {
  deps.setActiveLegend(category);
  deps.setActivePoint(undefined);
  deps.onValueChange()?.({
    categoryClicked: category,
    eventType: "category",
  });
}

/** Handles a legend click: selects the category, or clears when it is re-selected. */
function handleLegendSelect(
  raw: unknown,
  deps: ChartSelectionDeps,
  instance: EChartsType,
): void {
  const selectedCategory = extractLegendName(raw);
  if (selectedCategory === undefined) {
    return;
  }
  const isReselect =
    selectedCategory === deps.activeLegend() &&
    deps.activePoint() === undefined;
  if (isReselect) {
    deps.clearSelection();
  } else {
    applyLegendSelection(selectedCategory, deps);
  }
  instance.dispatchAction({ type: "legendAllSelect" });
}

/** What a series click needs: the selection deps, the row data and an optional event type resolver. */
interface SeriesClickConfig {
  deps: ChartSelectionDeps;
  getData: () => Record<string, unknown>[];
  resolveEventType?: (seriesName: string) => string;
}

function fireSeriesSelection(
  event: { seriesName: string; dataIndex: number },
  cfg: SeriesClickConfig,
): void {
  const { deps, getData, resolveEventType } = cfg;
  const dataPoint = getData()[event.dataIndex];
  deps.setActiveLegend(event.seriesName);
  deps.setActivePoint({
    dataIndex: event.dataIndex,
    seriesName: event.seriesName,
  });
  const eventType = resolveEventType?.(event.seriesName) ?? "bar";
  deps.onValueChange()?.({
    categoryClicked: event.seriesName,
    eventType,
    ...dataPoint,
  });
}

/** Handles a click on a data point: selects it, or clears when it is already selected. */
function handleSeriesClick(
  event: { seriesName: string; dataIndex: number },
  cfg: SeriesClickConfig,
): void {
  if (cfg.deps.onValueChange() === undefined) {
    return;
  }
  const active = cfg.deps.activePoint();
  if (
    active?.seriesName === event.seriesName &&
    active.dataIndex === event.dataIndex
  ) {
    cfg.deps.clearSelection();
    return;
  }
  fireSeriesSelection(event, cfg);
}

/** Attaches the legend and background click listeners that drive selection. */
function registerSelectionEvents(
  instance: EChartsType,
  deps: ChartSelectionDeps,
): void {
  instance.on("legendselectchanged", (rawEvent) => {
    handleLegendSelect(rawEvent, deps, instance);
  });
  instance.getZr().on("click", (zrEvent: { target?: unknown }) => {
    if (!deps.onValueChange() || zrEvent.target !== undefined) {
      return;
    }
    if (deps.activeLegend() !== undefined || deps.activePoint() !== undefined) {
      deps.clearSelection();
    }
  });
}

export const TOOLTIP_RESET = { active: false, label: "", payload: [] } as const;

export {
  extractLegendName,
  handleLegendSelect,
  handleSeriesClick,
  registerSelectionEvents,
};
export type { ChartSelectionDeps, ChartSelectionEvent, SeriesClickConfig };
