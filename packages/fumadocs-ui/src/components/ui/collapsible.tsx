import type { ComponentProps, JSX } from "@solidjs/web";
import type {
  Collapsible as BaseCollapsible,
  CollapsibleTrigger as BaseTrigger,
} from "@ui-sdk/solid/collapsible";

import { CollapsiblePanel } from "@ui-sdk/solid/collapsible";

import { cn } from "@/utils/cn";

export { Collapsible, CollapsibleTrigger } from "@ui-sdk/solid/collapsible";

export type CollapsibleProps = ComponentProps<typeof BaseCollapsible>;
export type CollapsibleContentProps = ComponentProps<typeof CollapsiblePanel>;
export type CollapsibleTriggerProps = ComponentProps<typeof BaseTrigger>;

/** The styled, animated panel of a collapsible. */
export function CollapsibleContent(
  props: CollapsibleContentProps,
): JSX.Element {
  return (
    <CollapsiblePanel
      {...props}
      class={(state) =>
        cn(
          "overflow-hidden [&[hidden]:not([hidden='until-found'])]:hidden h-(--collapsible-panel-height) transition-[height,opacity] data-starting-style:opacity-0 data-starting-style:h-0 data-ending-style:h-0 data-ending-style:opacity-0",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}
