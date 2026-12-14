import type { EChartsOption } from "echarts";

import type { AreaChartProps as LegacyAreaChartProps } from "./area-chart/area-chart";
import type { BarChartProps as LegacyBarChartProps } from "./bar-chart/types";
import type { ComboChartProps as LegacyComboChartProps } from "./combo-chart/types";
import type { DonutChartProps as LegacyDonutChartProps } from "./donut-chart/donut-chart";
import type { LineChartProps as LegacyLineChartProps } from "./line-chart/types";
import type { SparkChartProps as LegacySparkChartProps } from "./spark-chart/spark-chart";

/** How a field's values are measured; reserved for scale selection. */
type ChartFieldType = "nominal" | "ordinal" | "quantitative" | "temporal";

/** The kind of mark a chart draws a data point with. */
type ChartMark = "area" | "bar" | "donut" | "line" | "pie";

/** One record of chart data. */
type ChartRow = Record<string, unknown>;

/** The name of a string-keyed field of a row. */
type ChartFieldKey<TRow extends ChartRow> = Extract<keyof TRow, string>;

/** A field with display options. */
interface ChartFieldDefinition<TRow extends ChartRow> {
  field: ChartFieldKey<TRow>;
  /** Axis title used when the chart sets none. */
  label?: string;
  sortOrder?: "ascending" | "descending";
  type?: ChartFieldType;
  /** Formats the field's values on the axis and in the tooltip. */
  valueFormatter?: (value: unknown) => string;
}

/** A field of the data, by name or with display options. */
type ChartField<TRow extends ChartRow> =
  | ChartFieldDefinition<TRow>
  | ChartFieldKey<TRow>;

/** A selected data point. `undefined` is reported when the selection clears. */
interface ChartValueChangeEvent<TRow extends ChartRow = ChartRow> {
  /** Position of `row` in the chart's `data`. */
  dataIndex: number;
  mark: ChartMark;
  /** The source row behind the selected point. */
  row: TRow;
  /** The series the point belongs to, when the chart has named series. */
  series?: string;
}

/** Props every encoded chart takes. */
interface EncodedCommonProps<TRow extends ChartRow> {
  data: readonly TRow[];
  /** Called with the selected point, and with `undefined` when it clears. */
  onValueChange?: (value: ChartValueChangeEvent<TRow> | undefined) => void;
  /** Final native ECharts option hook for capabilities outside the semantic API. */
  optionTransform?: (option: EChartsOption) => EChartsOption;
}

/**
 * The encoding of a cartesian chart. One axis takes the category field; the
 * other takes one measure, several measures (wide data), or one measure
 * split into series by `color` (tidy data).
 */
interface CartesianEncodingProps<
  TRow extends ChartRow,
> extends EncodedCommonProps<TRow> {
  /** Splits one measure into a series per value of this field. */
  color?: ChartField<TRow>;
  x: ChartField<TRow> | readonly ChartField<TRow>[];
  y: ChartField<TRow> | readonly ChartField<TRow>[];
}

/** Props of `BarChart`. */
type BarChartProps<TRow extends ChartRow = ChartRow> = Omit<
  LegacyBarChartProps,
  "categories" | "data" | "index" | "layout" | "onValueChange" | "type"
> &
  CartesianEncodingProps<TRow> & {
    /** Stack the series on top of each other. */
    stack?: boolean;
  };

/** Props of `LineChart`. */
type LineChartProps<TRow extends ChartRow = ChartRow> = Omit<
  LegacyLineChartProps,
  "categories" | "data" | "index" | "onValueChange"
> &
  CartesianEncodingProps<TRow>;

/** Props of `AreaChart`. */
type AreaChartProps<TRow extends ChartRow = ChartRow> = Omit<
  LegacyAreaChartProps,
  "categories" | "data" | "index" | "onValueChange" | "type"
> &
  CartesianEncodingProps<TRow> & {
    /** Stack the series, as values or as shares of the total. */
    stack?: "normal" | "percent";
  };

/** Props of the three spark charts. */
type SparkChartProps<TRow extends ChartRow = ChartRow> = Omit<
  LegacySparkChartProps,
  "categories" | "data" | "index" | "onValueChange"
> &
  CartesianEncodingProps<TRow>;

/** Props of `DonutChart`. */
type DonutChartProps<TRow extends ChartRow = ChartRow> = Omit<
  LegacyDonutChartProps,
  "category" | "data" | "onValueChange" | "value" | "variant"
> &
  EncodedCommonProps<TRow> & {
    /** The field that names each slice. */
    color: ChartField<TRow>;
    /** The field that sizes each slice. */
    size: ChartField<TRow>;
    variant?: "donut" | "pie";
  };

/** One layer of a combo chart: a group of series drawn with the same mark. */
interface ChartLayer<TRow extends ChartRow> {
  /** The value axis the layer is drawn against. */
  axis?: "left" | "right";
  /** Splits the layer's measure into a series per value of this field. */
  color?: ChartField<TRow>;
  /** Series colors, by position; the theme palette fills the rest. */
  colors?: string[];
  showYAxis?: boolean;
  type: "area" | "bar" | "line";
  /** Formats the layer's values on its axis and in the tooltip. */
  valueFormatter?: (value: number) => string;
  y: ChartField<TRow> | readonly ChartField<TRow>[];
  yAxisLabel?: string;
  yAxisWidth?: number;
}

/** Props of `ComboChart`. */
type ComboChartProps<TRow extends ChartRow = ChartRow> = Omit<
  LegacyComboChartProps,
  | "barSeries"
  | "data"
  | "enableBiaxial"
  | "index"
  | "lineSeries"
  | "onValueChange"
> &
  EncodedCommonProps<TRow> & {
    layers: readonly ChartLayer<TRow>[];
    x: ChartField<TRow>;
  };

/** Props of `Chart`: the props of the chart its `type` names. */
type ChartProps<TRow extends ChartRow = ChartRow> =
  | ({ type: "area" } & AreaChartProps<TRow>)
  | ({ type: "bar" } & BarChartProps<TRow>)
  | ({ type: "combo" } & ComboChartProps<TRow>)
  | ({ type: "donut" | "pie" } & Omit<DonutChartProps<TRow>, "variant">)
  | ({ type: "line" } & LineChartProps<TRow>)
  | ({
      type: "spark-area" | "spark-bar" | "spark-line";
    } & SparkChartProps<TRow>);

export type {
  AreaChartProps,
  BarChartProps,
  CartesianEncodingProps,
  ChartField,
  ChartFieldDefinition,
  ChartFieldKey,
  ChartFieldType,
  ChartLayer,
  ChartMark,
  ChartProps,
  ChartRow,
  ChartValueChangeEvent,
  ComboChartProps,
  DonutChartProps,
  EncodedCommonProps,
  LineChartProps,
  SparkChartProps,
};
