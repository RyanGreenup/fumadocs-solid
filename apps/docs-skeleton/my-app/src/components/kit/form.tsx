import type { JSX } from "@solidjs/web";

import { Check, ChevronDown, Minus, Plus, X } from "@lucide/solid";
import {
  Checkbox as SdkCheckbox,
  CheckboxIndicator,
} from "@ui-sdk/solid/checkbox";
import {
  Field as SdkField,
  FieldDescription,
  FieldLabel,
} from "@ui-sdk/solid/field";
import {
  Input as SdkInput,
  InputClear,
  InputGroup as SdkInputGroup,
} from "@ui-sdk/solid/input";
import {
  NumberInput as SdkNumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/solid/number-input";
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
import { createMemo, For, Show } from "solid-js";

import { cn } from "../../lib/cn";
import { controlBox, focusRing, popup, popupItem, textControl } from "./styles";

interface FieldProps {
  /** The visible label, which also names the control for screen readers. */
  label: string;
  /** Help text under the control. */
  description?: JSX.Element;
  disabled?: boolean;
  class?: string;
}

function Field(props: FieldProps & { children: JSX.Element }): JSX.Element {
  return (
    <SdkField
      disabled={props.disabled}
      class={cn("not-prose my-4 flex max-w-sm flex-col gap-1.5", props.class)}
    >
      <FieldLabel class="text-sm font-medium text-fd-foreground data-disabled:opacity-50">
        {props.label}
      </FieldLabel>
      {props.children}
      <Show when={props.description}>
        {(description) => (
          <FieldDescription class="text-xs text-fd-muted-foreground">
            {description()}
          </FieldDescription>
        )}
      </Show>
    </SdkField>
  );
}

export interface CheckboxProps {
  label: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  class?: string;
}

export function Checkbox(props: CheckboxProps): JSX.Element {
  return (
    <label
      class={cn(
        "not-prose my-2 flex w-fit items-center gap-2 text-sm text-fd-foreground has-data-disabled:opacity-50",
        props.class,
      )}
    >
      <SdkCheckbox
        defaultChecked={props.defaultChecked}
        disabled={props.disabled}
        class={cn(
          "flex size-4 shrink-0 items-center justify-center rounded border border-fd-muted-foreground bg-fd-background text-fd-primary-foreground data-checked:border-fd-primary data-checked:bg-fd-primary",
          focusRing,
        )}
      >
        <CheckboxIndicator>
          <Check aria-hidden="true" class="size-3.5" stroke-width={3} />
        </CheckboxIndicator>
      </SdkCheckbox>
      {props.label}
    </label>
  );
}

export interface InputProps extends FieldProps {
  type?: "text" | "email" | "password" | "search" | "tel" | "url";
  placeholder?: string;
  defaultValue?: string;
}

export function Input(props: InputProps): JSX.Element {
  return (
    <Field {...props}>
      <SdkInput
        type={props.type ?? "text"}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        class={textControl}
      />
    </Field>
  );
}

export interface InputGroupProps extends InputProps {
  /** Text or an icon before the input, like `https://`. */
  start?: JSX.Element;
  /** Text or an icon after the input, like `.com`. */
  end?: JSX.Element;
  /** Adds a button that clears the input. */
  clearable?: boolean;
}

export function InputGroup(props: InputGroupProps): JSX.Element {
  const affix = "shrink-0 text-fd-muted-foreground [&_svg]:size-4";
  return (
    <Field {...props}>
      <SdkInputGroup
        class={cn(
          "flex h-9 items-center gap-2 px-3 focus-within:ring-2 focus-within:ring-fd-ring",
          controlBox,
        )}
      >
        <Show when={props.start}>
          {(start) => <span class={affix}>{start()}</span>}
        </Show>
        <SdkInput
          type={props.type ?? "text"}
          placeholder={props.placeholder}
          defaultValue={props.defaultValue}
          class="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-fd-muted-foreground"
        />
        <Show when={props.end}>
          {(end) => <span class={affix}>{end()}</span>}
        </Show>
        <Show when={props.clearable}>
          <InputClear
            aria-label={`Clear ${props.label}`}
            class={cn(
              "-me-1 rounded p-0.5 text-fd-muted-foreground hover:text-fd-foreground",
              focusRing,
            )}
          >
            <X aria-hidden="true" class="size-4" />
          </InputClear>
        </Show>
      </SdkInputGroup>
    </Field>
  );
}

export interface NumberInputProps extends FieldProps {
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** How the number shows, as `Intl.NumberFormat` options, like `{ style: "percent" }`. */
  format?: Intl.NumberFormatOptions;
}

export function NumberInput(props: NumberInputProps): JSX.Element {
  const step = cn(
    "flex w-9 shrink-0 items-center justify-center text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground data-disabled:opacity-50 data-disabled:hover:bg-transparent",
    focusRing,
  );
  return (
    <Field {...props}>
      <SdkNumberInput
        defaultValue={props.defaultValue}
        min={props.min}
        max={props.max}
        step={props.step}
        format={props.format}
      >
        <NumberInputGroup
          class={cn(
            "flex h-9 w-40 items-stretch overflow-hidden focus-within:ring-2 focus-within:ring-fd-ring",
            controlBox,
          )}
        >
          <NumberInputDecrement aria-label="Decrease" class={step}>
            <Minus aria-hidden="true" class="size-4" />
          </NumberInputDecrement>
          <NumberInputControl class="min-w-0 flex-1 bg-transparent text-center tabular-nums outline-none" />
          <NumberInputIncrement aria-label="Increase" class={step}>
            <Plus aria-hidden="true" class="size-4" />
          </NumberInputIncrement>
        </NumberInputGroup>
      </SdkNumberInput>
    </Field>
  );
}

export type Option =
  | string
  | { value: string; label: string; disabled?: boolean };

const toOption = (option: Option) =>
  typeof option === "string" ? { value: option, label: option } : option;

export interface SelectProps extends FieldProps {
  /** The choices, as text or as `{ value, label }`. */
  items: Option[];
  defaultValue?: string;
  placeholder?: string;
}

export function Select(props: SelectProps): JSX.Element {
  const items = createMemo(() => props.items.map(toOption));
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

export interface SegmentGroupProps {
  /** Names the group for screen readers, like "Package manager". */
  label: string;
  items: Option[];
  defaultValue?: string;
  disabled?: boolean;
  class?: string;
}

/** A row of buttons where one is chosen, with a highlight that slides to it. */
export function SegmentGroup(props: SegmentGroupProps): JSX.Element {
  const items = createMemo(() => props.items.map(toOption));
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
