import type { ComponentProps } from "@solidjs/web";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/solid/collapsible";

import { cn } from "@/utils/cn";

export { Collapsible, CollapsibleTrigger };

export type CollapsibleProps = ComponentProps<typeof Collapsible>;
export type CollapsibleContentProps = ComponentProps<typeof CollapsiblePanel>;
export type CollapsibleTriggerProps = ComponentProps<typeof CollapsibleTrigger>;

export function CollapsibleContent(props: CollapsibleContentProps) {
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
