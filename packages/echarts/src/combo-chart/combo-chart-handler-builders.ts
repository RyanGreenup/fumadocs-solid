import type { EChartsType } from "echarts/core";

import type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
} from "../core/echart";
import type {
  ChartSelectionDeps,
  ChartSelectionEvent,
} from "../helpers/event-handlers";
import type { ComboColorMaps } from "./combo-color-maps";
import type { ComboChartEventProps, TooltipProps } from "./types";

import { safeToString } from "../helpers/chart-builders";
import { DATA_ZERO } from "../helpers/constants";
import {
  registerSelectionEvents,
  handleSeriesClick as sharedHandleSeriesClick,
} from "../helpers/event-handlers";

/** The state accessors and callbacks that the combo chart handlers read when an event fires. */
interface ComboChartHandlerDeps extends ChartSelectionDeps {
  getAllCategories: () => string[];
  getColorByCategory: () => Map<string, string>;
  getData: () => Record<string, unknown>[];
  getIndex: () => string;
  getSeriesTypeByCategory: () => Map<string, "bar" | "line">;

  tooltipCallback: () => ((props: TooltipProps) => void) | undefined;
}

/** What `buildComboEventHandlers` needs: selection state, the color maps, the rows and the user callbacks. */
interface ComboHandlerConfig {
  activeLegend: () => string | undefined;
  activePoint: () =>
    | {
        seriesName: string;
        dataIndex: number;
      }
    | undefined;
  clearSelection: () => void;
  colorMaps: ComboColorMaps;
  data: Record<string, unknown>[];
  index: string;

  onValueChange: () => ((value?: ComboChartEventProps) => void) | undefined;
  setActiveLegend: (val: string | undefined) => void;
  setActivePoint: (
    val:
      | {
          seriesName: string;
          dataIndex: number;
        }
      | undefined,
  ) => void;

  tooltipCallback: () => ((props: TooltipProps) => void) | undefined;
}

/**
 * Narrows the shared selection event to the combo event: the shared handlers
 * type `eventType` as a string, the combo chart only emits these three.
 */
function toComboEvent(
  value: ChartSelectionEvent | undefined,
): ComboChartEventProps {
  if (value === undefined) {
    return undefined;
  }
  if (value.eventType === "line") {
    return { ...value, eventType: "line" };
  }
  if (value.eventType === "category") {
    return { ...value, eventType: "category" };
  }
  return { ...value, eventType: "bar" };
}

function adaptOnValueChange(
  getCallback: ComboHandlerConfig["onValueChange"],
): ChartSelectionDeps["onValueChange"] {
  return () => {
    const onChange = getCallback();
    if (onChange === undefined) {
      return onChange;
    }
    return (value: ChartSelectionEvent | undefined): void => {
      onChange(toComboEvent(value));
    };
  };
}

function buildComboDeps(cfg: ComboHandlerConfig): ComboChartHandlerDeps {
  return {
    activeLegend: cfg.activeLegend,
    activePoint: cfg.activePoint,
    clearSelection: cfg.clearSelection,
    getAllCategories: cfg.colorMaps.allCategories,
    getColorByCategory: cfg.colorMaps.colorByCategory,
    getData: () => cfg.data,
    getIndex: () => cfg.index,
    getSeriesTypeByCategory: cfg.colorMaps.seriesTypeByCategory,
    onValueChange: adaptOnValueChange(cfg.onValueChange),
    setActiveLegend: cfg.setActiveLegend,
    setActivePoint: cfg.setActivePoint,
    tooltipCallback: cfg.tooltipCallback,
  };
}

function createHandleAxisPointer(
  deps: ComboChartHandlerDeps,
): (event: EchartAxisPointerEvent) => void {
  return (event: EchartAxisPointerEvent): void => {
    const idx = event.dataIndex;
    const data = deps.getData();
    if (idx < DATA_ZERO || idx >= data.length) {
      return;
    }
    const point = data[idx];
    if (point === undefined) {
      return;
    }
    deps.tooltipCallback()?.({
      active: true,
      label: safeToString(point[deps.getIndex()]),
      payload: deps.getAllCategories().map((category) => ({
        category,
        color: deps.getColorByCategory().get(category) ?? "",
        payload: point,
        value: Number(point[category] ?? DATA_ZERO),
      })),
    });
  };
}

/** The event handlers that the combo chart hands to `Echart`. */
interface ComboEventHandlers {
  handleAxisPointer: (event: EchartAxisPointerEvent) => void;
  handleGlobalOut: () => void;
  handleInit: (instance: EChartsType) => void;
  handleSeriesClick: (event: EchartSeriesClickEvent) => void;
}

/** Builds the series click, axis pointer, global out and init handlers of the combo chart. */
function buildComboEventHandlers(cfg: ComboHandlerConfig): ComboEventHandlers {
  const deps = buildComboDeps(cfg);
  const resolveEventType = (seriesName: string): string =>
    deps.getSeriesTypeByCategory().get(seriesName) ?? "bar";
  return {
    handleAxisPointer: createHandleAxisPointer(deps),
    handleGlobalOut: (): void => {
      cfg.tooltipCallback()?.({ active: false, label: "", payload: [] });
    },
    handleInit: (instance: EChartsType): void => {
      registerSelectionEvents(instance, deps);
    },
    handleSeriesClick: (event: EchartSeriesClickEvent): void => {
      sharedHandleSeriesClick(event, {
        deps,
        getData: deps.getData,
        resolveEventType,
      });
    },
  };
}

export { buildComboEventHandlers };
export type { ComboChartHandlerDeps, ComboEventHandlers, ComboHandlerConfig };
