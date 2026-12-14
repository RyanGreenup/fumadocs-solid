import type { JSX } from "@solidjs/web";

import { omit } from "solid-js";

import type { SelectionEvent } from "./chart-encoding";
import type { ChartRow, DonutChartProps } from "./chart-types";

import { fieldName, toValueChangeHandler } from "./chart-encoding";
import { DonutChart as InnerDonutChart } from "./donut-chart/donut-chart";
import { definedProps } from "./helpers/defined-props";

// The inner chart reports the clicked slice as a copy of its row
function matchRow<TRow extends ChartRow>(
  data: readonly TRow[],
  event: Readonly<SelectionEvent>,
): TRow | undefined {
  return data.find((row) =>
    Object.entries(row).every(([key, value]) => event[key] === value),
  );
}

/**
 * A donut, or a pie with `variant="pie"`: one slice per row, named by the
 * `color` field and sized by the `size` field.
 */
function DonutChart<TRow extends ChartRow>(
  props: Readonly<DonutChartProps<TRow>>,
): JSX.Element {
  const rest = omit(props, "color", "data", "onValueChange", "size", "variant");
  return (
    <InnerDonutChart
      {...rest}
      data={[...props.data]}
      category={fieldName(props.color)}
      value={fieldName(props.size)}
      {...definedProps({
        onValueChange: toValueChangeHandler({
          onValueChange: props.onValueChange,
          data: props.data,
          mark: () => (props.variant === "pie" ? "pie" : "donut"),
          sourceRow: (event) => matchRow(props.data, event),
        }),
        variant: props.variant,
      })}
    />
  );
}

export { DonutChart };
