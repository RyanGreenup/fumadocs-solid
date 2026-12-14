import type {
  ChartField,
  ChartFieldDefinition,
  ChartMark,
  ChartRow,
  ChartValueChangeEvent,
} from "./chart-types";

import { safeToString } from "./helpers/chart-builders";

/** What the inner charts report for a selection: the series and its row. */
interface SelectionEvent {
  categoryClicked: string;
  [key: string]: unknown;
}

/** The encoding of a cartesian chart, read off its props. */
interface CartesianEncoding<TRow extends ChartRow> {
  color: ChartField<TRow> | undefined;
  data: readonly TRow[];
  x: ChartField<TRow> | readonly ChartField<TRow>[];
  y: ChartField<TRow> | readonly ChartField<TRow>[];
}

/** A cartesian encoding resolved to the wide shape the inner charts draw. */
interface NormalizedCartesian<TRow extends ChartRow> {
  /** The series names: the measure fields, or the values of `color`. */
  categories: string[];
  /** One row per category-axis value, with one key per series. */
  data: ChartRow[];
  /** The category field. */
  index: string;
  /** `vertical` when the measures are on the x axis. */
  layout: "horizontal" | "vertical";
  /** Finds the source row behind a selection the inner chart reports. */
  sourceRow: (event: SelectionEvent) => TRow | undefined;
  valueFormatter: ((value: number) => string) | undefined;
  xLabel: string | undefined;
  yLabel: string | undefined;
}

interface ResolvedAxes<TRow extends ChartRow> {
  indexDef: ChartFieldDefinition<TRow>;
  layout: "horizontal" | "vertical";
  measureDefs: ChartFieldDefinition<TRow>[];
  xLabel: string | undefined;
  yLabel: string | undefined;
}

interface ValueChangeConfig<TRow extends ChartRow> {
  onValueChange:
    | ((value: ChartValueChangeEvent<TRow> | undefined) => void)
    | undefined;
  data: readonly TRow[];
  /** The mark a series is drawn with. */
  mark: (series: string) => ChartMark;
  sourceRow: (event: SelectionEvent) => TRow | undefined;
}

const SINGLE = 1;

/** Normalizes a field given by name or with options. */
function fieldDefinition<TRow extends ChartRow>(
  field: ChartField<TRow>,
): ChartFieldDefinition<TRow> {
  return typeof field === "string" ? { field } : field;
}

const isFieldList = <TRow extends ChartRow>(
  field: ChartField<TRow> | readonly ChartField<TRow>[],
): field is readonly ChartField<TRow>[] => Array.isArray(field);

/** Normalizes one field or a list of fields. */
function fieldDefinitions<TRow extends ChartRow>(
  field: ChartField<TRow> | readonly ChartField<TRow>[],
): ChartFieldDefinition<TRow>[] {
  const fields = isFieldList(field) ? field : [field];
  return fields.map((item) => fieldDefinition(item));
}

/** The name of a field. */
function fieldName<TRow extends ChartRow>(field: ChartField<TRow>): string {
  return fieldDefinition(field).field;
}

/** The series a row belongs to under a `color` field. */
function seriesKey(row: ChartRow, colorField: string): string {
  return safeToString(row[colorField]);
}

function resolveAxes<TRow extends ChartRow>(
  encoding: CartesianEncoding<TRow>,
): ResolvedAxes<TRow> {
  const xFields = fieldDefinitions(encoding.x);
  const yFields = fieldDefinitions(encoding.y);
  const xIsWide = xFields.length > SINGLE;
  const yIsWide = yFields.length > SINGLE;
  if (xIsWide && yIsWide) {
    throw new Error("Only one chart axis can contain multiple fields");
  }
  if (encoding.color !== undefined && (xIsWide || yIsWide)) {
    throw new Error(
      "The color channel cannot be combined with a multi-field axis",
    );
  }
  const layout = xIsWide ? "vertical" : "horizontal";
  const [indexDef] = layout === "horizontal" ? xFields : yFields;
  const measureDefs = layout === "horizontal" ? yFields : xFields;
  if (indexDef === undefined || measureDefs.length < SINGLE) {
    throw new Error(
      "Charts require one category field and at least one measure field",
    );
  }
  return {
    indexDef,
    layout,
    measureDefs,
    xLabel: xFields[0]?.label,
    yLabel: yFields[0]?.label,
  };
}

/**
 * Pivots tidy rows into one row per index value, with one key per series.
 * Series are named by the values of the color field, in order of appearance.
 */
function pivotRows(
  data: readonly ChartRow[],
  fields: { color: string; index: string; measure: string },
): { categories: string[]; rows: ChartRow[] } {
  const categories = new Set<string>();
  const rowsByIndex = new Map<unknown, ChartRow>();
  for (const source of data) {
    const indexValue = source[fields.index];
    const series = seriesKey(source, fields.color);
    categories.add(series);
    const target = rowsByIndex.get(indexValue) ?? {
      [fields.index]: indexValue,
    };
    target[series] = source[fields.measure];
    rowsByIndex.set(indexValue, target);
  }
  return { categories: [...categories], rows: [...rowsByIndex.values()] };
}

/**
 * Resolves a cartesian encoding to the wide shape the inner charts draw:
 * wide data passes through, tidy data is pivoted by its color field.
 */
function normalizeCartesian<TRow extends ChartRow>(
  encoding: CartesianEncoding<TRow>,
): NormalizedCartesian<TRow> {
  const axes = resolveAxes(encoding);
  const index = axes.indexDef.field;
  const [measure] = axes.measureDefs;
  const shared = {
    index,
    layout: axes.layout,
    valueFormatter: measure?.valueFormatter,
    xLabel: axes.xLabel,
    yLabel: axes.yLabel,
  };
  if (encoding.color === undefined || measure === undefined) {
    return {
      ...shared,
      categories: axes.measureDefs.map((definition) => definition.field),
      data: [...encoding.data],
      sourceRow: (event) =>
        encoding.data.find((row) => row[index] === event[index]),
    };
  }
  const color = fieldName(encoding.color);
  const pivoted = pivotRows(encoding.data, {
    color,
    index,
    measure: measure.field,
  });
  return {
    ...shared,
    categories: pivoted.categories,
    data: pivoted.rows,
    sourceRow: (event) =>
      encoding.data.find(
        (row) =>
          row[index] === event[index] &&
          seriesKey(row, color) === event.categoryClicked,
      ),
  };
}

/**
 * Adapts `onValueChange` to the selection events of the inner charts: maps
 * a selection to its source row, and reports `undefined` when it clears.
 * Returns `undefined` without a callback, so the inner chart stays inert.
 */
function toValueChangeHandler<TRow extends ChartRow>(
  config: ValueChangeConfig<TRow>,
): ((event: SelectionEvent | undefined) => void) | undefined {
  const notify = config.onValueChange;
  if (notify === undefined) {
    return undefined;
  }
  return (event) => {
    if (event === undefined) {
      const cleared: ChartValueChangeEvent<TRow> | undefined = undefined;
      notify(cleared);
      return;
    }
    const row = config.sourceRow(event);
    if (row === undefined) {
      // A legend selection names a series, not a data point
      return;
    }
    const series = event.categoryClicked;
    notify({
      dataIndex: config.data.indexOf(row),
      mark: config.mark(series),
      row,
      ...(series !== "" && { series }),
    });
  };
}

export {
  fieldDefinition,
  fieldDefinitions,
  fieldName,
  normalizeCartesian,
  pivotRows,
  seriesKey,
  toValueChangeHandler,
};
export type {
  CartesianEncoding,
  NormalizedCartesian,
  SelectionEvent,
  ValueChangeConfig,
};
