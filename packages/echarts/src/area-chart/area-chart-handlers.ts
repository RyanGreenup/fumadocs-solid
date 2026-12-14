import type { JSX } from "@solidjs/web";
import type { EChartsOption } from "echarts";
import type { EChartsType } from "echarts/core";

import type { EchartProps } from "../core/echart";
import type {
  EchartAxisPointerEvent,
  EchartSeriesClickEvent,
} from "../core/echart-types";
import type { AreaChartHandlerDeps } from "./area-chart-builders";
import type { AreaChartEventProps, TooltipCallbackProps } from "./types";

import { readName } from "../core/echart-types";
import {
  areaHandleAxisPointer,
  areaHandleGlobalOut,
  areaHandleSeriesClick,
} from "./area-chart-builders";

/** The props the chart forwards to `Echart` unchanged; each is `undefined` when not given. */
interface EchartExtrasSource {
  class: string | undefined;
  optionTransform: ((option: EChartsOption) => EChartsOption) | undefined;
  style: JSX.CSSProperties | undefined;
}

function areaHandleInit(
  deps: AreaChartHandlerDeps,
): (instance: EChartsType) => void {
  return (instance): void => {
    instance.on("legendselectchanged", (rawEvent) => {
      const eventName = readName(rawEvent);
      if (eventName === undefined) {
        return;
      }
      deps.onValueChange()?.({
        categoryClicked: eventName,
        eventType: "category",
      });
      instance.dispatchAction({ type: "legendAllSelect" });
    });
  };
}

interface AreaHandlers {
  handleAxisPointer: (event: EchartAxisPointerEvent) => void;
  handleGlobalOut: () => void;
  handleInit: (instance: EChartsType) => void;
  handleSeriesClick: (event: EchartSeriesClickEvent) => void;
}

/** Creates the chart event handlers, all reading their inputs through `deps`. */
function createAreaChartHandlers(deps: AreaChartHandlerDeps): AreaHandlers {
  return {
    handleAxisPointer: areaHandleAxisPointer(deps),
    handleGlobalOut: areaHandleGlobalOut(deps),
    handleInit: areaHandleInit(deps),
    handleSeriesClick: areaHandleSeriesClick(deps),
  };
}

interface AreaChartHandlerBindings {
  onInit: AreaHandlers["handleInit"] | undefined;
  onSeriesClick: AreaHandlers["handleSeriesClick"] | undefined;
  onAxisPointerUpdate: AreaHandlers["handleAxisPointer"] | undefined;
  onGlobalOut: AreaHandlers["handleGlobalOut"] | undefined;
}

function resolveIfDefined<TVal>(
  condition: unknown,
  value: TVal,
): TVal | undefined {
  if (condition !== undefined) {
    return value;
  }
  return undefined;
}

/** Picks the handlers to bind: click handlers need `onValueChange`, tooltip handlers need `tooltipCallback`. */
function resolveAreaHandlerBindings(
  local: {
    onValueChange?: (value: AreaChartEventProps) => void;
    tooltipCallback?: (props: TooltipCallbackProps) => void;
  },
  handlers: AreaHandlers,
): AreaChartHandlerBindings {
  return {
    onAxisPointerUpdate: resolveIfDefined(
      local.tooltipCallback,
      handlers.handleAxisPointer,
    ),
    onGlobalOut: resolveIfDefined(
      local.tooltipCallback,
      handlers.handleGlobalOut,
    ),
    onInit: resolveIfDefined(local.onValueChange, handlers.handleInit),
    onSeriesClick: resolveIfDefined(
      local.onValueChange,
      handlers.handleSeriesClick,
    ),
  };
}

/** Collects the `Echart` props that are set, omitting every undefined one. */
function buildEchartExtras(
  source: EchartExtrasSource,
  tooltipRenderer: EchartProps["tooltipRenderer"],
  bindings: AreaChartHandlerBindings,
): Omit<EchartProps, "option"> {
  return {
    ...(source.optionTransform !== undefined && {
      optionTransform: source.optionTransform,
    }),
    ...(tooltipRenderer !== undefined && { tooltipRenderer }),
    ...(source.class !== undefined && { class: source.class }),
    ...(source.style !== undefined && { style: source.style }),
    ...(bindings.onInit !== undefined && { onInit: bindings.onInit }),
    ...(bindings.onSeriesClick !== undefined && {
      onSeriesClick: bindings.onSeriesClick,
    }),
    ...(bindings.onAxisPointerUpdate !== undefined && {
      onAxisPointerUpdate: bindings.onAxisPointerUpdate,
    }),
    ...(bindings.onGlobalOut !== undefined && {
      onGlobalOut: bindings.onGlobalOut,
    }),
  };
}

export {
  buildEchartExtras,
  createAreaChartHandlers,
  resolveAreaHandlerBindings,
};
export type { AreaChartHandlerBindings, AreaHandlers };
