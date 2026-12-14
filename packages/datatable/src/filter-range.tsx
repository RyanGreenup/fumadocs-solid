import type { JSX } from "@solidjs/web";

import ChevronDownIcon from "@lucide/solid/icons/chevron-down";
import ChevronUpIcon from "@lucide/solid/icons/chevron-up";
import { createEffect, createMemo, createSignal } from "solid-js";

import type { Column, RowData } from "./features";

import { createDebounced } from "./debounce";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type Bound = number | undefined;
type Range = readonly [Bound, Bound];

interface RangeBoundInputProps {
  /** The accessible name of the input. */
  label: string;
  onValueChange: (value: Bound) => void;
  placeholder: string;
  value: Bound;
}

interface RangeFilterProps<T extends RowData> {
  column: Column<T>;
}

const DEBOUNCE_MS = 300;
const STEP_CLASS =
  "text-fd-muted-foreground hover:bg-fd-muted hover:text-fd-foreground flex flex-1 cursor-pointer items-center justify-center [&>svg]:size-3";

// Numbers show as typed: no group separators, and no rounding to the three
// decimals that the number format has by default
const RANGE_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 20,
  useGrouping: false,
};

function isBound(value: unknown): value is Bound {
  return value === undefined || typeof value === "number";
}

// The filter value of a range column, or two open bounds
function toRange(value: unknown): Range {
  if (Array.isArray(value) && value.length === 2) {
    const pair: readonly unknown[] = value;
    const [min, max] = pair;
    if (isBound(min) && isBound(max)) {
      return [min, max];
    }
  }
  return [undefined, undefined];
}

function boundPlaceholder(label: string, bound: Bound): string {
  return bound === undefined ? label : `${label} (${bound})`;
}

function parseBound(text: string): Bound {
  const trimmed = text.trim();
  if (trimmed === "") {
    return undefined;
  }
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

function formatBound(value: Bound): string {
  return value === undefined ? "" : value.toLocaleString("en", RANGE_FORMAT);
}

/**
 * One bound of the range filter: a number input that can be empty. Reports
 * the number, or undefined for empty text, after a debounce delay, so that
 * a filter pass does not run on every key. The arrow keys and the stepper
 * buttons move the value by one.
 */
function RangeBoundInput(props: RangeBoundInputProps): JSX.Element {
  // The memo changes only when the filter holds a different number, so a new
  // `props.value` replaces the input only then and does not undo what the
  // user types.
  const committed = createMemo(() => formatBound(props.value));
  const [shown, setShown] = createSignal(() => committed());
  const report = createDebounced(
    (value: Bound) => {
      props.onValueChange(value);
    },
    () => DEBOUNCE_MS,
  );
  const step = (delta: number): void => {
    const next = (parseBound(shown()) ?? 0) + delta;
    setShown(formatBound(next));
    report(next);
  };

  return (
    <div class="relative">
      <Input
        aria-label={props.label}
        class="pe-8 tabular-nums"
        inputmode="decimal"
        placeholder={props.placeholder}
        size="sm"
        value={shown()}
        onInput={(event) => {
          const text = event.currentTarget.value;
          setShown(text);
          report(parseBound(text));
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            step(event.key === "ArrowUp" ? 1 : -1);
          }
        }}
      />
      <div class="border-fd-border absolute inset-y-px end-px flex w-6 flex-col overflow-hidden rounded-e-md border-s">
        <button
          aria-label={`Increase ${props.label.toLowerCase()}`}
          class={STEP_CLASS}
          tabindex={-1}
          type="button"
          onClick={() => {
            step(1);
          }}
        >
          <ChevronUpIcon aria-hidden="true" />
        </button>
        <button
          aria-label={`Decrease ${props.label.toLowerCase()}`}
          class={STEP_CLASS}
          tabindex={-1}
          type="button"
          onClick={() => {
            step(-1);
          }}
        >
          <ChevronDownIcon aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Numeric minimum and maximum filter. The missing bounds start from the
 * smallest and largest value in the column unless the column turns that off.
 */
function RangeFilter<T extends RowData>(
  props: RangeFilterProps<T>,
): JSX.Element {
  const filterValue = (): Range => toRange(props.column.getFilterValue());
  const facetBounds = (): Range => {
    const bounds = props.column.getFacetedMinMaxValues();
    return bounds === undefined
      ? [undefined, undefined]
      : [Math.floor(bounds[0]), Math.ceil(bounds[1])];
  };
  const setBound = (index: 0 | 1, value: Bound): void => {
    props.column.setFilterValue((old: unknown): Range => {
      const next: [Bound, Bound] = [...toRange(old)];
      next[index] = value;
      return next;
    });
  };

  createEffect(
    (): Range | undefined => {
      if (props.column.columnDef.meta?.rangeDefaultsToFacetedMinMax === false) {
        return undefined;
      }
      const [min, max] = facetBounds();
      const [currentMin, currentMax] = filterValue();
      const isComplete = currentMin !== undefined && currentMax !== undefined;
      if (min === undefined || max === undefined || isComplete) {
        return undefined;
      }
      return [currentMin ?? min, currentMax ?? max];
    },
    (defaults) => {
      if (defaults !== undefined) {
        props.column.setFilterValue(defaults);
      }
    },
  );

  return (
    <>
      <RangeBoundInput
        label="Minimum"
        placeholder={boundPlaceholder("Min", facetBounds()[0])}
        value={filterValue()[0]}
        onValueChange={(value) => {
          setBound(0, value);
        }}
      />
      <RangeBoundInput
        label="Maximum"
        placeholder={boundPlaceholder("Max", facetBounds()[1])}
        value={filterValue()[1]}
        onValueChange={(value) => {
          setBound(1, value);
        }}
      />
      <Button
        class="self-end"
        size="sm"
        variant="ghost"
        onClick={() => {
          props.column.setFilterValue(undefined);
        }}
      >
        Clear
      </Button>
    </>
  );
}

export { RangeFilter };
