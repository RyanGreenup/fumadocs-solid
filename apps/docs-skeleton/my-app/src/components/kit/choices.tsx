import type { JSX } from "@solidjs/web";

import { Check, ChevronDown } from "@lucide/solid";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control";
import {
  Select as SdkSelect,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select";
import { createMemo, For } from "solid-js";

import type { FieldProps } from "./field";

import { cn } from "../../lib/cn";
import { Field } from "./field";
import { controlBox, focusRing, popup, popupItem } from "./styles";

type Option = string | { value: string; label: string; disabled?: boolean };

const toOption = (option: Option): Exclude<Option, string> =>
  typeof option === "string" ? { value: option, label: option } : option;

interface SelectProps extends FieldProps {
  /** The choices, as text or as `{ value, label }`. */
  items: Option[];
  defaultValue?: string;
  placeholder?: string;
}

/** A labelled list of choices that opens from a button. */
function Select(props: SelectProps): JSX.Element {
  const items = createMemo(() => props.items.map((item) => toOption(item)));
  return (
    <Field {...props}>
      <SdkSelect
        items={items()}
        defaultValue={props.defaultValue}
        placeholder={props.placeholder ?? "Choose..."}
      >
        <SelectTrigger
          class={cn(
            "flex h-9 w-full items-center justify-between gap-2 px-3 text-start",
            controlBox,
            focusRing,
          )}
        >
          <SelectValue class="truncate data-placeholder:text-fd-muted-foreground" />
          <ChevronDown
            aria-hidden="true"
            class="size-4 shrink-0 text-fd-muted-foreground"
          />
        </SelectTrigger>
        <SelectContent class={popup} sideOffset={4}>
          <For each={items()} keyed={(item) => item.value}>
            {(item) => (
              <SelectItem
                value={item().value}
                disabled={item().disabled}
                class={cn(popupItem, "relative pe-8")}
              >
                {item().label}
                <SelectItemIndicator class="absolute end-2 flex">
                  <Check aria-hidden="true" class="size-4" />
                </SelectItemIndicator>
              </SelectItem>
            )}
          </For>
        </SelectContent>
      </SdkSelect>
    </Field>
  );
}

interface SegmentGroupProps {
  /** Names the group for screen readers, like "Package manager". */
  label: string;
  items: Option[];
  defaultValue?: string;
  disabled?: boolean;
  class?: string;
}

/** A row of buttons where one is chosen, with a highlight that slides to it. */
function SegmentGroup(props: SegmentGroupProps): JSX.Element {
  const items = createMemo(() => props.items.map((item) => toOption(item)));
  return (
    <SegmentedControl
      aria-label={props.label}
      defaultValue={props.defaultValue ?? items()[0]?.value}
      disabled={props.disabled}
      class={cn(
        "not-prose relative my-4 inline-flex rounded-lg border bg-fd-muted p-0.5 text-sm data-disabled:opacity-50",
        props.class,
      )}
    >
      <SegmentedControlIndicator class="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-md bg-fd-background shadow-sm transition-all duration-200 not-data-visible:hidden" />
      <For each={items()} keyed={(item) => item.value}>
        {(item) => (
          <SegmentedControlItem
            value={item().value}
            disabled={item().disabled}
            class={cn(
              "relative z-10 rounded-md px-3 py-1 font-medium text-fd-muted-foreground transition-colors hover:text-fd-foreground data-checked:text-fd-foreground",
              focusRing,
            )}
          >
            {item().label}
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}

export type { Option, SelectProps, SegmentGroupProps };
export { Select, SegmentGroup };
