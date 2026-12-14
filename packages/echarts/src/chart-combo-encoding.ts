import type { SelectionEvent } from "./chart-encoding";
import type { ChartLayer, ChartMark, ChartRow } from "./chart-types";
import type { ComboSeriesConfig } from "./combo-chart/types";

import { fieldDefinitions, fieldName, seriesKey } from "./chart-encoding";
import { definedProps } from "./helpers/defined-props";

/** The encoding of a combo chart, read off its props. */
interface ComboEncoding<TRow extends ChartRow> {
  data: readonly TRow[];
  /** The category field shared by every layer. */
  index: string;
  layers: readonly ChartLayer<TRow>[];
}

/** A combo encoding resolved to the two series groups the inner chart draws. */
interface NormalizedCombo<TRow extends ChartRow> {
  barSeries: ComboSeriesConfig;
  /** One row per category-axis value, with one key per series. */
  data: ChartRow[];
  /** True when a layer asks for the right-hand value axis. */
  enableBiaxial: boolean;
  lineSeries: ComboSeriesConfig;
  /** The mark of the layer a series belongs to. */
  mark: (series: string) => ChartMark;
  /** Finds the source row behind a selection the inner chart reports. */
  sourceRow: (event: SelectionEvent) => TRow | undefined;
}

// One series of a layer: a measure field, or one value of the layer's
// color field
interface LayerSeries {
  /** The color field that splits the layer, when it is tidy. */
  colorField: string | undefined;
  /** The series color the layer gives this position, if any. */
  color: string | undefined;
  mark: "area" | "bar" | "line";
  /** The field the series reads its values from. */
  measure: string;
  name: string;
}

const isBar = (entry: LayerSeries): boolean => entry.mark === "bar";

function tidyLayerSeries<TRow extends ChartRow>(
  layer: ChartLayer<TRow>,
  data: readonly TRow[],
  colorField: string,
): LayerSeries[] {
  const [measure] = fieldDefinitions(layer.y);
  if (measure === undefined) {
    return [];
  }
  const names = [...new Set(data.map((row) => seriesKey(row, colorField)))];
  return names.map((name, position) => ({
    color: layer.colors?.[position],
    colorField,
    mark: layer.type,
    measure: measure.field,
    name,
  }));
}

function layerSeries<TRow extends ChartRow>(
  layer: ChartLayer<TRow>,
  data: readonly TRow[],
): LayerSeries[] {
  if (layer.color !== undefined) {
    return tidyLayerSeries(layer, data, fieldName(layer.color));
  }
  return fieldDefinitions(layer.y).map((definition, position) => ({
    color: layer.colors?.[position],
    colorField: undefined,
    mark: layer.type,
    measure: definition.field,
    name: definition.field,
  }));
}

// Wide layers already have one key per series, so their rows pass through.
// A tidy layer needs its rows folded into one row per index value
function comboRows(
  data: readonly ChartRow[],
  index: string,
  series: readonly LayerSeries[],
): ChartRow[] {
  if (series.every((entry) => entry.colorField === undefined)) {
    return [...data];
  }
  const rowsByIndex = new Map<unknown, ChartRow>();
  for (const source of data) {
    const indexValue = source[index];
    const target = rowsByIndex.get(indexValue) ?? { [index]: indexValue };
    for (const entry of series) {
      const belongs =
        entry.colorField === undefined
          ? target[entry.name] === undefined
          : seriesKey(source, entry.colorField) === entry.name;
      if (belongs) {
        target[entry.name] = source[entry.measure];
      }
    }
    rowsByIndex.set(indexValue, target);
  }
  return [...rowsByIndex.values()];
}

// The inner chart draws two groups, bars and lines, each against one value
// axis, so the axis options of a group come from its first layer
function seriesGroup<TRow extends ChartRow>(
  series: readonly LayerSeries[],
  layer: ChartLayer<TRow> | undefined,
): ComboSeriesConfig {
  return {
    areaCategories: series
      .filter((entry) => entry.mark === "area")
      .map((entry) => entry.name),
    categories: series.map((entry) => entry.name),
    colors: series.map((entry) => entry.color),
    ...definedProps({
      showYAxis: layer?.showYAxis,
      valueFormatter: layer?.valueFormatter,
      yAxisLabel: layer?.yAxisLabel,
      yAxisWidth: layer?.yAxisWidth,
    }),
  };
}

/**
 * Resolves combo layers to the bar group and the line group the inner chart
 * draws. A layer with a `color` field is split into one series per value of
 * that field; `area` layers join the line group and are drawn filled.
 */
function normalizeCombo<TRow extends ChartRow>(
  encoding: ComboEncoding<TRow>,
): NormalizedCombo<TRow> {
  const { data, index, layers } = encoding;
  const series = layers.flatMap((layer) => layerSeries(layer, data));
  const seriesByName = new Map(series.map((entry) => [entry.name, entry]));
  return {
    barSeries: seriesGroup(
      series.filter((entry) => isBar(entry)),
      layers.find((layer) => layer.type === "bar"),
    ),
    data: comboRows(data, index, series),
    enableBiaxial: layers.some((layer) => layer.axis === "right"),
    lineSeries: seriesGroup(
      series.filter((entry) => !isBar(entry)),
      layers.find((layer) => layer.type !== "bar"),
    ),
    mark: (name) => seriesByName.get(name)?.mark ?? "bar",
    sourceRow: (event) => {
      const colorField = seriesByName.get(event.categoryClicked)?.colorField;
      return data.find(
        (row) =>
          row[index] === event[index] &&
          (colorField === undefined ||
            seriesKey(row, colorField) === event.categoryClicked),
      );
    },
  };
}

export { normalizeCombo };
export type { ComboEncoding, NormalizedCombo };
