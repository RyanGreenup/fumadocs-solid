import type { JSX } from "@solidjs/web";

import CheckIcon from "@lucide/solid/icons/check";
import ChevronDownIcon from "@lucide/solid/icons/chevron-down";
import {
  Select as Root,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select";
import { cn } from "cn";
import { For } from "solid-js";

interface SelectOption<T extends string> {
  label: string;
  value: T;
}

interface SelectProps<T extends string> {
  /** Names the trigger. */
  "aria-label": string;
  class?: string;
  options: readonly SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A single-choice select with the look of the fumadocs-ui popovers. */
function Select<T extends string>(props: SelectProps<T>): JSX.Element {
  return (
    <Root
      items={[...props.options]}
      value={props.value}
      onValueChange={(next) => {
        const option = props.options.find(
          (candidate) => candidate.value === next,
        );
        if (option !== undefined) {
          props.onChange(option.value);
        }
      }}
    >
      <SelectTrigger
        aria-label={props["aria-label"]}
        class={cn(
          "inline-flex h-8 cursor-pointer items-center justify-between gap-2 rounded-md border border-fd-border bg-fd-background px-2.5 text-sm text-fd-foreground transition-colors outline-none hover:bg-fd-accent focus-visible:ring-2 focus-visible:ring-fd-ring",
          props.class,
        )}
      >
        <SelectValue class="truncate" />
        <ChevronDownIcon
          aria-hidden="true"
          class="size-4 shrink-0 text-fd-muted-foreground"
        />
      </SelectTrigger>
      <SelectContent
        sideOffset={4}
        class="z-50 max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin) overflow-y-auto rounded-xl border border-fd-border bg-fd-popover/80 p-1 text-sm text-fd-popover-foreground shadow-lg backdrop-blur-lg outline-none data-closed:animate-fd-popover-out data-open:animate-fd-popover-in"
      >
        <For each={props.options}>
          {(option) => (
            <SelectItem
              value={option.value}
              class="flex cursor-pointer items-center justify-between gap-4 rounded-md px-2 py-1.5 outline-none select-none data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground"
            >
              {option.label}
              <SelectItemIndicator class="text-fd-primary">
                <CheckIcon aria-hidden="true" class="size-4" />
              </SelectItemIndicator>
            </SelectItem>
          )}
        </For>
      </SelectContent>
    </Root>
  );
}

export { Select, type SelectOption };
