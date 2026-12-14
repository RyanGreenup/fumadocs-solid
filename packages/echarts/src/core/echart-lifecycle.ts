import type { EChartsOption } from "echarts";
import type { ECharts, init } from "echarts/core";

import {
  createEffect,
  onCleanup,
  onSettled,
  snapshot,
  untrack,
} from "solid-js";

import type { EchartProps } from "./echart";
import type { EchartTooltipColors } from "./theme";

import {
  buildRendererTooltip,
  buildThemeTooltip,
  resolveTooltipBase,
} from "./echart-tooltip";
import { isRecord } from "./echart-types";

type TooltipColorsAccessor = () => EchartTooltipColors;

interface EchartMutableState {
  container: HTMLDivElement | undefined;
  instance: ECharts | undefined;
  disposed: boolean;
  resizeObserver: ResizeObserver | undefined;
  disposeTooltip: (() => void) | undefined;
}

interface EchartInternals {
  finalOption: () => EChartsOption;
  initChart: (container: HTMLDivElement) => ECharts;
}

interface EchartState {
  setContainerRef: (el: HTMLDivElement) => void;
}

interface EchartStateConfig {
  eprops: EchartProps;
  /** The `init` of the ECharts build the chart modules are registered on. */
  initEcharts: typeof init;
  tooltipColors: TooltipColorsAccessor;
}

const FIRST = 0;

// `updateAxisPointer` is not in ECharts' typed event map, so its payload
// arrives as `unknown`
function readAxisPointerValue(rawEvent: unknown): number | string | undefined {
  if (!isRecord(rawEvent)) {
    return undefined;
  }
  const { axesInfo } = rawEvent;
  if (!Array.isArray(axesInfo)) {
    return undefined;
  }
  const first: unknown = axesInfo[FIRST];
  if (!isRecord(first)) {
    return undefined;
  }
  const { value } = first;
  return typeof value === "number" || typeof value === "string"
    ? value
    : undefined;
}

// Listeners are attached once and read the handler props when an event
// fires, so a handler that is set or replaced after mount still runs.
// ECharts can fire an event from inside `setOption`, which runs in the
// option effect, so the reads are untracked on purpose
function registerEventHandlers(instance: ECharts, eprops: EchartProps): void {
  instance.on("click", "series", (params) => {
    untrack(() => eprops.onSeriesClick)?.({
      data: params.data,
      dataIndex: params.dataIndex,
      name: params.name,
      seriesName: params.seriesName ?? "",
      seriesType: params.seriesType,
      value: params.value,
    });
  });
  instance.on("updateAxisPointer", (rawEvent: unknown) => {
    const axisValue = readAxisPointerValue(rawEvent);
    if (axisValue !== undefined) {
      untrack(() => eprops.onAxisPointerUpdate)?.({
        axisValue,
        dataIndex: Number(axisValue),
      });
    }
  });
  instance.on("globalout", () => {
    untrack(() => eprops.onGlobalOut)?.();
  });
}

function applyExplicitSize(
  inst: ECharts,
  width: number | undefined,
  height: number | undefined,
): void {
  if (width === undefined && height === undefined) {
    return;
  }
  inst.resize({
    ...(height !== undefined && { height }),
    ...(width !== undefined && { width }),
  });
}

function scheduleAnimateMount(
  ms: EchartMutableState,
  internals: EchartInternals,
  eprops: EchartProps,
): void {
  const inst = ms.instance;
  if (inst === undefined) {
    return;
  }
  requestAnimationFrame(() => {
    if (ms.disposed || inst.isDisposed()) {
      return;
    }
    inst.setOption(internals.finalOption(), eprops.setOptionOpts);
  });
}

function mountEchartFrame(
  ms: EchartMutableState,
  internals: EchartInternals,
  eprops: EchartProps,
): void {
  const { container } = ms;
  if (ms.disposed || container === undefined) {
    return;
  }
  ms.instance = internals.initChart(container);
  // ResizeObserver covers both window resize and container resize (e.g.
  // Sidebar toggle) -- no separate window listener needed.
  ms.resizeObserver = new ResizeObserver(() => {
    if (ms.instance !== undefined && !ms.disposed) {
      ms.instance.resize();
    }
  });
  ms.resizeObserver.observe(container);
  // Apply the option after one more frame so the ResizeObserver's
  // Initial resize fires against an empty instance (nothing to disrupt).
  // ECharts then sees empty -> data and plays the entrance animation.
  if (eprops.animateOnMount !== false) {
    scheduleAnimateMount(ms, internals, eprops);
  }
}

function buildFinalOption(
  ms: EchartMutableState,
  cfg: EchartStateConfig,
): () => EChartsOption {
  return (): EChartsOption => {
    const raw = snapshot(cfg.eprops.option());
    const opt = cfg.eprops.optionTransform?.(raw) ?? raw;
    const base = resolveTooltipBase(opt);
    const renderer = cfg.eprops.tooltipRenderer;
    if (renderer === undefined) {
      // Read inside the accessor so the option effect tracks theme changes.
      return buildThemeTooltip(base, opt, cfg.tooltipColors());
    }
    return buildRendererTooltip({
      base,
      getDispose: () => ms.disposeTooltip,
      opt,
      renderer,
      setDispose: (dispose) => {
        ms.disposeTooltip = dispose;
      },
    });
  };
}

function buildEchartInternals(
  ms: EchartMutableState,
  cfg: EchartStateConfig,
): EchartInternals {
  const { eprops } = cfg;
  const finalOption = buildFinalOption(ms, cfg);
  const initChart = (container: HTMLDivElement): ECharts => {
    const instance = cfg.initEcharts(container, eprops.theme, {
      renderer: "canvas",
    });
    if (eprops.animateOnMount === false) {
      instance.setOption(finalOption(), eprops.setOptionOpts);
    }
    applyExplicitSize(instance, eprops.width, eprops.height);
    eprops.onInit?.(instance);
    registerEventHandlers(instance, eprops);
    return instance;
  };
  return { finalOption, initChart };
}

function cleanupEchartState(ms: EchartMutableState): void {
  ms.disposed = true;
  ms.disposeTooltip?.();
  ms.resizeObserver?.disconnect();
  ms.resizeObserver = undefined;
  if (ms.instance !== undefined && !ms.instance.isDisposed()) {
    ms.instance.dispose();
  }
  ms.instance = undefined;
  ms.container = undefined;
}

function registerEchartEffect(
  ms: EchartMutableState,
  internals: EchartInternals,
  eprops: EchartProps,
): void {
  // Reactively update when option/size props change. The instance guard
  // Prevents duplicate work during init (there is no instance until rAF fires).
  createEffect(
    () => ({
      // Track reactive inputs -- eprops.option() calls the accessor, registering
      // A dependency on whatever signal/memo produces the option.
      opt: internals.finalOption(),
      // Reading width/height here registers them as reactive dependencies.
      explicitHeight: eprops.height,
      explicitWidth: eprops.width,
      setOptionOpts: eprops.setOptionOpts,
    }),
    (next) => {
      const { instance } = ms;
      if (instance === undefined || ms.disposed) {
        return;
      }
      // ECharts lays the chart out inside `setOption`, calling the option's
      // formatters. Those read chart props for the value they have now; the
      // option memo is what tracks them
      untrack(() => {
        instance.setOption(next.opt, {
          notMerge: true,
          ...next.setOptionOpts,
        });
        applyExplicitSize(instance, next.explicitWidth, next.explicitHeight);
      });
    },
  );
}

/**
 * Owns one ECharts instance for a host element: creates it once the element
 * is in the document, keeps its option and size in step with the props, and
 * disposes it with the owner.
 */
function createEchartState(cfg: EchartStateConfig): EchartState {
  const { eprops } = cfg;
  const ms: EchartMutableState = {
    container: undefined,
    disposeTooltip: undefined,
    disposed: false,
    instance: undefined,
    resizeObserver: undefined,
  };
  const internals = buildEchartInternals(ms, cfg);
  onSettled(() => {
    // ECharts calls getComputedStyle during init, which requires the container to be
    // Connected to the document. SolidJS assigns refs before DOM insertion,
    // So defer to the next frame to guarantee the element is live.
    requestAnimationFrame(() => {
      mountEchartFrame(ms, internals, eprops);
    });
  });
  registerEchartEffect(ms, internals, eprops);
  onCleanup(() => {
    cleanupEchartState(ms);
  });
  return {
    setContainerRef: (el) => {
      ms.container = el;
    },
  };
}

export { createEchartState };
export type { EchartState, EchartStateConfig };
