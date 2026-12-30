import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronRight } from "@lucide/solid";
import {
  Accordion as Root,
  AccordionHeader as Header,
  AccordionPanel,
  AccordionTrigger as Trigger,
} from "@ui-sdk/solid/accordion";

import { cn } from "@/utils/cn";

export { AccordionItem } from "@ui-sdk/solid/accordion";

/** The styled root of an accordion. Its items can all be closed. */
export function Accordion(props: ComponentProps<typeof Root>): JSX.Element {
  return (
    <Root
      collapsible
      {...props}
      class={(state) =>
        cn(
          "divide-y divide-fd-border overflow-hidden rounded-lg border bg-fd-card",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** The styled header of an item. */
export function AccordionHeader(
  props: ComponentProps<typeof Header>,
): JSX.Element {
  return (
    <Header
      {...props}
      class={(state) =>
        cn(
          "scroll-m-24 not-prose flex flex-row items-center text-fd-card-foreground font-medium has-focus-visible:bg-fd-accent",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** The styled button that opens an item. */
export function AccordionTrigger(
  props: Omit<ComponentProps<typeof Trigger>, "children"> & {
    children?: JSX.Element;
  },
): JSX.Element {
  return (
    <Trigger
      {...props}
      class={(state) =>
        cn(
          "group flex flex-1 items-center gap-2 px-3 py-2.5 text-start focus-visible:outline-hidden",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    >
      <ChevronRight class="size-4 shrink-0 text-fd-muted-foreground transition-transform duration-200 group-data-open:rotate-90" />
      {props.children}
    </Trigger>
  );
}

/** The styled, animated panel of an item. */
export function AccordionContent(
  props: ComponentProps<typeof AccordionPanel>,
): JSX.Element {
  return (
    <AccordionPanel
      {...props}
      class={(state) =>
        cn(
          "h-(--accordion-panel-height) overflow-hidden transition-[height] ease-out data-ending-style:h-0 data-starting-style:h-0",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}
