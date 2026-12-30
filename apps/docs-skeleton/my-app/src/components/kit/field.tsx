import type { JSX } from "@solidjs/web";

import {
  Field as SdkField,
  FieldDescription,
  FieldLabel,
} from "@ui-sdk/solid/field";
import { Show } from "solid-js";

import { cn } from "../../lib/cn";

export interface FieldProps {
  /** The visible label, which also names the control for screen readers. */
  label: string;
  /** Help text under the control. */
  description?: JSX.Element;
  disabled?: boolean;
  class?: string;
}

/** A form control with its label and help text. */
export function Field(
  props: FieldProps & { children: JSX.Element },
): JSX.Element {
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
