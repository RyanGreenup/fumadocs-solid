import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDownIcon } from "@lucide/solid";

import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import {
  createTOCPopover,
  TOCProgress,
  usePageLabel,
  TOCList,
} from "@/layouts/notebook/page/toc-parts";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

import type { TOCDropdownProps } from "./toc-dropdown";

import { ActiveHeading } from "./active-heading";

type TOCPopoverProps = TOCDropdownProps & {
  container?: ComponentProps<"div">;
};

/** the TOC bar for mobile */
function TOCPopover(props: TOCPopoverProps): JSX.Element {
  const { open, setOpen, ref } = createTOCPopover();
  return (
    <Collapsible
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
      render={(part) => <nav {...part} />}
      aria-label={t("On this page")}
      {...props.container}
      style={definedStyle(props.container?.style)}
      class={cn(
        "max-md:layout:[--fd-toc-popover-height:--spacing(10)]",
        props.container?.class,
      )}
    >
      <header
        ref={ref}
        // not the page banner
        role="none"
        class="bg-fd-card"
      >
        <CollapsibleTrigger
          {...props.trigger}
          style={definedStyle(props.trigger?.style)}
          class={cn(
            "flex w-full h-10 items-center gap-2.5 px-4 text-start text-sm text-fd-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring",
            props.trigger?.class,
          )}
        >
          <TOCProgress
            size={18}
            class={cn("shrink-0", open() && "text-fd-primary")}
          />
          <ActiveHeading
            fallback={usePageLabel()}
            class={cn(
              "flex-1 transition-colors",
              open() && "text-fd-foreground",
            )}
          />
          <ChevronDownIcon
            class={cn(
              "size-4 shrink-0 mx-0.5 transition-transform",
              open() && "rotate-180",
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent
          {...props.content}
          style={definedStyle(props.content?.style)}
        >
          <div class="flex flex-col px-4 max-h-[50vh]">
            {props.header}
            <TOCList
              {...props}
              style={props.style ?? "block"}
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

export type { TOCPopoverProps };
export { TOCPopover };
