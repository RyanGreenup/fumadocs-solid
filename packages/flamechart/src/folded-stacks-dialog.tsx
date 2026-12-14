import type { FlameFrame, FlameUnit } from "@ryangreenup/echarts";
import type { JSX } from "@solidjs/web";

import { foldedToFrame } from "@ryangreenup/echarts";
import { Textarea } from "@ui-sdk/solid/textarea";
import { createSignal } from "solid-js";

import type { SelectOption } from "./ui/select";

import { Button } from "./ui/button";
import { Dialog, DialogContent } from "./ui/dialog";
import { Select } from "./ui/select";

/** Props for `FoldedStacksDialog`. */
interface FoldedStacksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the profile built from the pasted stacks. */
  onLoad: (frame: FlameFrame) => void;
  /** Stacks the baseline box starts with, as an example of the format. */
  defaultBaseline?: string | undefined;
}

const UNITS: SelectOption<FlameUnit>[] = [
  { label: "Count", value: "short" },
  { label: "Nanoseconds", value: "ns" },
  { label: "Bytes", value: "bytes" },
];

const STACKS =
  "w-full resize-y rounded-md border border-fd-border bg-fd-background p-2.5 font-mono text-xs text-fd-foreground outline-none placeholder:text-fd-muted-foreground focus-visible:border-fd-ring focus-visible:ring-2 focus-visible:ring-fd-ring/30";

/**
 * Picks the unit of the pasted values.
 *
 * @param props - The unit and the change handler.
 * @returns The select.
 */
const UnitSelect = (props: {
  value: FlameUnit;
  onChange: (unit: FlameUnit) => void;
}): JSX.Element => (
  <Select
    aria-label="Unit"
    class="w-40"
    options={UNITS}
    value={props.value}
    onChange={(unit) => {
      props.onChange(unit);
    }}
  />
);

/**
 * A dialog that builds a profile from pasted folded stacks: a baseline, and
 * an optional comparison that makes the profile a diff. A line that cannot
 * be parsed is reported in the dialog, which then stays open.
 *
 * @param props - The open state and the load handler.
 * @returns The dialog.
 */
const FoldedStacksDialog = (props: FoldedStacksDialogProps): JSX.Element => {
  const [baseline, setBaseline] = createSignal(
    () => props.defaultBaseline ?? "",
  );
  const [comparison, setComparison] = createSignal("");
  const [unit, setUnit] = createSignal<FlameUnit>("short");
  const [message, setMessage] = createSignal("");
  const load = (): void => {
    try {
      props.onLoad(
        foldedToFrame({
          baseline: baseline(),
          comparison: comparison(),
          unit: unit(),
        }),
      );
      setMessage("");
      props.onOpenChange(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  };
  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => {
        props.onOpenChange(open);
      }}
    >
      <DialogContent
        description="One stack per line, frames separated by ; then a space and the value, for example: main;handle;db.query 42"
        title="Load folded stacks"
      >
        <div class="flex flex-col gap-2">
          <Textarea
            aria-label="Baseline stacks"
            class={`${STACKS} h-40`}
            placeholder="Baseline (required)"
            value={baseline()}
            onValueChange={(value) => {
              setBaseline(value);
            }}
          />
          <Textarea
            aria-label="Comparison stacks"
            class={`${STACKS} h-24`}
            placeholder="Comparison (optional, makes a diff profile)"
            value={comparison()}
            onValueChange={(value) => {
              setComparison(value);
            }}
          />
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <p class="me-auto text-sm text-fd-error" role="alert">
            {message()}
          </p>
          <UnitSelect
            value={unit()}
            onChange={(next) => {
              setUnit(next);
            }}
          />
          <Button
            variant="outline"
            onClick={() => {
              props.onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button onClick={load}>Load</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export { FoldedStacksDialog };
export type { FoldedStacksDialogProps };
