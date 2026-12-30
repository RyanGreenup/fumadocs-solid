import type { JSX, ComponentProps } from "@solidjs/web";

import { ChevronDown } from "@lucide/solid";
import { omit } from "solid-js";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

import type { TOCPopoverOptions } from "../../notebook/page/toc-parts";

import { useDocsLayout } from "..";
import {
  createTOCPopover,
  TOCList,
  TOCPopoverLabel,
} from "../../notebook/page/toc-parts";
import { PageProgress } from "./progress";

type TOCPopoverProps = TOCPopoverOptions;

/** The table of contents above the page on narrow screens. */
function TOCPopover(props: TOCPopoverProps): JSX.Element {
  const layout = useDocsLayout();
  const { open, setOpen, ref } = createTOCPopover();
  return (
    <Collapsible
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
      data-toc-popover=""
      render={(part) => <nav {...part} />}
      aria-label={t("On this page")}
      {...props.container}
      style={definedStyle(props.container?.style)}
      class={cn(
        "sticky top-(--fd-docs-row-2) z-10 [grid-area:toc-popover] h-(--fd-toc-popover-height) xl:hidden max-xl:layout:[--fd-toc-popover-height:--spacing(10)]",
        props.container?.class,
      )}
    >
      <header
        ref={ref}
        role="none"
        class={cn(
          "border-b backdrop-blur-sm transition-colors",
          (!layout.isNavTransparent || open()) && "bg-fd-background/80",
          open() && "shadow-lg",
        )}
      >
        <PageTOCPopoverTrigger {...props.trigger} open={open()} />
        <CollapsibleContent
          data-toc-popover-content=""
          {...props.content}
          style={definedStyle(props.content?.style)}
        >
          <div class="flex flex-col px-4 max-h-[50vh] md:px-6">
            {props.header}
            <TOCList
              {...props}
              class="ms-px"
              onSelect={() => {
                setOpen(false);
              }}
            />
            {props.footer}
          </div>
        </CollapsibleContent>
      </header>
    </Collapsible>
  );
}

function PageTOCPopoverTrigger(
  props: ComponentProps<"button"> & { open: boolean },
): JSX.Element {
  const rest = omit(props, "open", "children");
  return (
    <CollapsibleTrigger
      {...rest}
      style={definedStyle(props.style)}
      class={cn(
        "flex w-full h-10 items-center text-sm text-fd-muted-foreground gap-2.5 px-4 py-2.5 text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring [&_svg]:size-4 md:px-6",
        props.class,
      )}
      data-toc-popover-trigger=""
    >
      <PageProgress class={cn("shrink-0", props.open && "text-fd-primary")} />
      <TOCPopoverLabel open={props.open} />
      <ChevronDown
        class={cn(
          "shrink-0 transition-transform mx-0.5",
          props.open && "rotate-180",
        )}
      />
    </CollapsibleTrigger>
  );
}

export type { TOCPopoverProps };
export { TOCPopover };
