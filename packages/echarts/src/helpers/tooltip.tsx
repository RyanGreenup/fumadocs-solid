import type { Component } from "solid-js";

import { createMemo } from "solid-js";

import type {
  EchartCustomTooltipProps,
  EchartTooltipRenderer,
} from "../core/echart-tooltip";
import type { EchartTooltipFormatter } from "../core/echart-types";

import { buildSeriesTooltipRenderer } from "../core/echart-tooltip";
import { safeToString } from "./chart-builders";

const TOOLTIP_NUMBER_FMT = new Intl.NumberFormat("en-AU", {
  maximumFractionDigits: 2,
});

/**
 * Default tooltip value formatter for the cartesian charts: thousands
 * separators and at most two decimals. Non-numeric values pass through as text.
 */
function formatTooltipValue(value: unknown): string {
  const num = Number(value);
  if (Number.isNaN(num)) {
    if (value === undefined) {
      return "";
    }
    return safeToString(value);
  }
  return TOOLTIP_NUMBER_FMT.format(num);
}

/** Inputs for `createTooltipRenderer`: the optional custom tooltip component and the chart rows. */
interface TooltipConfigParams<
  TData extends Record<string, unknown> = Record<string, unknown>,
> {
  customTooltip: Component<EchartCustomTooltipProps> | undefined;
  data: TData[];
}

/** Inputs for `resolveTooltipConfig`. */
interface TooltipOptionParams {
  /** A custom tooltip component replaces the whole tooltip body. */
  hasCustomTooltip: boolean;
  tooltipFormatter: EchartTooltipFormatter | undefined;
  /** The chart's value formatter, after its default was applied. */
  valueFormatter: (value: number) => string;
  /** The default the chart gives `valueFormatter` when the caller sets none. */
  defaultValueFormatter: (value: number) => string;
}

/** The tooltip option fragment that `resolveTooltipConfig` returns; empty when a custom tooltip is active. */
interface TooltipConfig {
  formatter?: EchartTooltipFormatter;
  valueFormatter?: (value: unknown) => string;
}

/**
 * Reactive hook: returns a memo wrapping buildSeriesTooltipRenderer.
 * Tracks customTooltip and data reactively so changes propagate.
 */
function createTooltipRenderer<TData extends Record<string, unknown>>(
  getParams: () => TooltipConfigParams<TData>,
): () => EchartTooltipRenderer | undefined {
  const renderer = createMemo((): EchartTooltipRenderer | undefined => {
    const { customTooltip, data } = getParams();
    if (!customTooltip) {
      return undefined;
    }
    return buildSeriesTooltipRenderer(customTooltip, data);
  });
  return renderer;
}

/**
 * Wraps a chart's value formatter for an ECharts tooltip, which passes the
 * raw value. Without a formatter of the caller's own, tooltip values get
 * thousands separators and at most two decimals.
 */
function toTooltipValueFormatter(
  valueFormatter: ((value: number) => string) | undefined,
): (value: unknown) => string {
  if (valueFormatter === undefined) {
    return formatTooltipValue;
  }
  return (value) => valueFormatter(Number(value));
}

/**
 * Resolves how a chart's tooltip is formatted, in order of precedence: a
 * custom tooltip component (nothing to configure, the renderer draws it),
 * then `tooltipFormatter`, then `valueFormatter`.
 */
function resolveTooltipConfig(params: TooltipOptionParams): TooltipConfig {
  if (params.hasCustomTooltip) {
    return {};
  }
  if (params.tooltipFormatter !== undefined) {
    return { formatter: params.tooltipFormatter };
  }
  const ownFormatter =
    params.valueFormatter === params.defaultValueFormatter
      ? undefined
      : params.valueFormatter;
  return { valueFormatter: toTooltipValueFormatter(ownFormatter) };
}

export {
  createTooltipRenderer,
  formatTooltipValue,
  resolveTooltipConfig,
  toTooltipValueFormatter,
};
export type { TooltipConfig, TooltipConfigParams, TooltipOptionParams };
