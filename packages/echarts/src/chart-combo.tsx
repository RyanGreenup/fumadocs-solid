import type { JSX } from "@solidjs/web";

import { createMemo, omit } from "solid-js";

import type { ChartRow, ComboChartProps } from "./chart-types";

import { normalizeCombo } from "./chart-combo-encoding";
import { fieldName, toValueChangeHandler } from "./chart-encoding";
import { ComboChart as InnerComboChart } from "./combo-chart/combo-chart";
import { definedProps } from "./helpers/defined-props";

/**
 * Bars, lines and filled areas over one category axis. Each layer draws its
 * `y` fields with one mark; a layer with `axis="right"` puts the line group
 * on a second value axis.
 */
function ComboChart<TRow extends ChartRow>(
  props: Readonly<ComboChartProps<TRow>>,
): JSX.Element {
  const normalized = createMemo(() =>
    normalizeCombo({
      data: props.data,
      index: fieldName(props.x),
      layers: props.layers,
    }),
  );
  const rest = omit(props, "data", "layers", "onValueChange", "x");
  return (
    <InnerComboChart
      {...rest}
      data={normalized().data}
      index={fieldName(props.x)}
      barSeries={normalized().barSeries}
      lineSeries={normalized().lineSeries}
      enableBiaxial={normalized().enableBiaxial}
      {...definedProps({
        onValueChange: toValueChangeHandler({
          onValueChange: props.onValueChange,
          data: props.data,
          mark: normalized().mark,
          sourceRow: normalized().sourceRow,
        }),
      })}
    />
  );
}

export { ComboChart };
