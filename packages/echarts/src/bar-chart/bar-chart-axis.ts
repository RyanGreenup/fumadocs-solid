import type {
  CategoryAxisConfig,
  CategoryAxisOption,
  ValueAxisConfig,
  ValueAxisOption,
} from "../helpers/axis-builders";

import { buildCategoryAxis, buildValueAxis } from "../helpers/axis-builders";

/** Settings shared by the category and value axes of a bar chart. */
interface AxisConfig {
  allowDecimals: boolean;
  categoryAxisLabelFormatter: (value: string, index: number) => string;
  categoryData: string[];
  maxValue: number | undefined;
  showGridLines: boolean;
  tickGap: number;
  valueAxisMin: number | "dataMin" | undefined;
  valueFormatter: (value: number) => string;
  wrapLabels?: number;
  yAxisWidth: number;
}

/** Inputs for `buildAxes`: the shared axis settings, theme colors and which axes to show. */
interface BuildAxesParams {
  axisConfig: AxisConfig;
  /** Concrete axis line color (from the chart theme). */
  axisLineColor: string;
  isHorizontal: boolean;
  showXAxis: boolean;
  showYAxis: boolean;
  /** Concrete grid split line color (from the chart theme). */
  splitLineColor: string;
  xAxisLabel: string | undefined;
  yAxisLabel: string | undefined;
}

/** The x and y axis options of a bar chart; the category axis is x when horizontal and y when vertical. */
interface BarAxes {
  xAxis: CategoryAxisOption | ValueAxisOption;
  yAxis: CategoryAxisOption | ValueAxisOption;
}

/** Builds the category and value axis options and assigns them to x and y by chart layout. */
function buildAxes(params: BuildAxesParams): BarAxes {
  const { wrapLabels } = params.axisConfig;
  const categoryCfg: Omit<CategoryAxisConfig, "show" | "xAxisLabel"> = {
    axisLineColor: params.axisLineColor,
    categoryData: params.axisConfig.categoryData,
    labelFormatter: params.axisConfig.categoryAxisLabelFormatter,
    tickGap: params.axisConfig.tickGap,
    ...(wrapLabels !== undefined && { wrapLabels }),
  };
  const valueCfg: Omit<ValueAxisConfig, "showYAxis" | "yAxisLabel"> = {
    allowDecimals: params.axisConfig.allowDecimals,
    maxValue: params.axisConfig.maxValue,
    minValue: params.axisConfig.valueAxisMin,
    showGridLines: params.axisConfig.showGridLines,
    splitLineColor: params.splitLineColor,
    valueFormatter: params.axisConfig.valueFormatter,
    yAxisWidth: params.axisConfig.yAxisWidth,
  };
  if (params.isHorizontal) {
    const category = buildCategoryAxis({
      ...categoryCfg,
      show: params.showXAxis,
      xAxisLabel: params.xAxisLabel,
    });
    const value = buildValueAxis({
      ...valueCfg,
      showYAxis: params.showYAxis,
      yAxisLabel: params.yAxisLabel,
    });
    return { xAxis: category, yAxis: value };
  }
  const category = buildCategoryAxis({
    ...categoryCfg,
    show: params.showYAxis,
    xAxisLabel: params.yAxisLabel,
  });
  const value = buildValueAxis({
    ...valueCfg,
    showYAxis: params.showXAxis,
    yAxisLabel: params.xAxisLabel,
  });
  return { xAxis: value, yAxis: category };
}

export { buildAxes };
export type { AxisConfig, BarAxes };
