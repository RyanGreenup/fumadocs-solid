import type { JSX } from "@solidjs/web";

import { Check, Minus, Plus, X } from "@lucide/solid";
import {
  Checkbox as SdkCheckbox,
  CheckboxIndicator,
} from "@ui-sdk/solid/checkbox";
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
import { Show } from "solid-js";

import type { FieldProps } from "./field";

import { cn } from "../../lib/cn";
import { Field } from "./field";
import { controlBox, focusRing, textControl } from "./styles";

export interface CheckboxProps {
  label: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  class?: string;
}

/** A labelled checkbox. */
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

/** A labelled text input. */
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

/** A labelled text input with text, icons or a clear button beside it. */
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

/** A labelled number input with buttons that step its value. */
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

export type { Option, SegmentGroupProps, SelectProps } from "./choices";
export { SegmentGroup, Select } from "./choices";
