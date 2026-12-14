import type { JSX } from "@solidjs/web";
import type {
  DefaultLabelFormatterCallbackParams,
  EChartsOption,
  TooltipComponentOption,
} from "echarts";
import type { Component } from "solid-js";

import { render } from "@solidjs/web";

import type { EchartTooltipParams } from "./echart-types";
import type { EchartTooltipColors } from "./theme";

/** One series entry handed to a custom tooltip component. */
interface EchartCustomTooltipPayloadItem {
  category: string;
  value: number;
  color: string;
  payload: Record<string, unknown>;
}

/** Props of a custom tooltip component. */
interface EchartCustomTooltipProps {
  active: boolean;
  label: string;
  payload: EchartCustomTooltipPayloadItem[];
}

/** Renders the tooltip body for the data points under the pointer. */
type EchartTooltipRenderer = (params: EchartTooltipParams) => JSX.Element;

interface RendererTooltipParams {
  base: TooltipComponentOption;
  opt: EChartsOption;
  renderer: EchartTooltipRenderer;
  getDispose: () => (() => void) | undefined;
  setDispose: (dispose: (() => void) | undefined) => void;
}

const ZERO = 0;
const TOOLTIP_BORDER_WIDTH = 0;
const TOOLTIP_PADDING = 0;

// ECharts adds `axisValueLabel` to the params of an axis tooltip, but its
// callback type does not declare it
function readAxisValueLabel(
  item: Readonly<DefaultLabelFormatterCallbackParams>,
): string | undefined {
  if (!("axisValueLabel" in item)) {
    return undefined;
  }
  const { axisValueLabel } = item;
  return typeof axisValueLabel === "string" ? axisValueLabel : undefined;
}

function toPayloadItem(
  item: Readonly<DefaultLabelFormatterCallbackParams>,
  data: readonly Readonly<Record<string, unknown>>[],
): EchartCustomTooltipPayloadItem {
  return {
    category: item.seriesName ?? "",
    color: typeof item.color === "string" ? item.color : "",
    payload: { ...data[item.dataIndex] },
    value: typeof item.value === "number" ? item.value : ZERO,
  };
}

/**
 * Adapts a custom tooltip component to an ECharts tooltip renderer: maps the
 * hovered data points to the component's `label` and `payload` props.
 */
function buildSeriesTooltipRenderer(
  Tooltip: Component<EchartCustomTooltipProps>,
  data: readonly Readonly<Record<string, unknown>>[],
): EchartTooltipRenderer {
  return (params) => {
    const items = Array.isArray(params) ? params : [params];
    const [first] = items;
    const label =
      first === undefined ? "" : (readAxisValueLabel(first) ?? first.name);
    const payload = items.map((item) => toPayloadItem(item, data));
    return <Tooltip active label={label} payload={payload} />;
  };
}

/** Fills in the theme's tooltip colors where the option sets none. */
function buildThemeTooltip(
  base: Readonly<TooltipComponentOption>,
  opt: Readonly<EChartsOption>,
  colors: Readonly<EchartTooltipColors>,
): EChartsOption {
  return {
    ...opt,
    tooltip: {
      ...base,
      backgroundColor: base.backgroundColor ?? colors.backgroundColor,
      borderColor: base.borderColor ?? colors.borderColor,
      textStyle: {
        color: colors.textColor,
        ...base.textStyle,
      },
    },
  };
}

/**
 * Replaces the tooltip formatter with one that mounts the Solid renderer in
 * a detached node, disposing the previous render on every update.
 */
function buildRendererTooltip(
  rp: Readonly<RendererTooltipParams>,
): EChartsOption {
  return {
    ...rp.opt,
    tooltip: {
      ...rp.base,
      backgroundColor: "transparent",
      borderWidth: TOOLTIP_BORDER_WIDTH,
      formatter: (params: EchartTooltipParams): HTMLElement => {
        rp.getDispose()?.();
        const container = document.createElement("div");
        rp.setDispose(render(() => rp.renderer(params), container));
        return container;
      },
      padding: TOOLTIP_PADDING,
    },
  };
}

/** The option's single tooltip component, or an empty one. */
function resolveTooltipBase(
  opt: Readonly<EChartsOption>,
): TooltipComponentOption {
  if (Array.isArray(opt.tooltip) || opt.tooltip === undefined) {
    return {};
  }
  return opt.tooltip;
}

export {
  buildRendererTooltip,
  buildSeriesTooltipRenderer,
  buildThemeTooltip,
  resolveTooltipBase,
};
export type {
  EchartCustomTooltipPayloadItem,
  EchartCustomTooltipProps,
  EchartTooltipRenderer,
  RendererTooltipParams,
};
