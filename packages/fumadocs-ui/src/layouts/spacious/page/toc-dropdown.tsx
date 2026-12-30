import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDownIcon } from "@lucide/solid";
import { Popover, PopoverTrigger, PopoverContent } from "@ui-sdk/solid/popover";
import { createSignal } from "solid-js";

import { TOCProgress, TOCList } from "@/layouts/notebook/page/toc-parts";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

import type { TOCContent } from "./toc-types";

import { ActiveHeading } from "./active-heading";

type TOCDropdownProps = TOCContent & {
  trigger?: ComponentProps<"button">;
  content?: ComponentProps<"div">;
};

/** the TOC dropdown for page header */
function TOCDropdown(props: TOCDropdownProps): JSX.Element {
  const [open, setOpen] = createSignal(false);
  return (
    <Popover
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
    >
      <PopoverTrigger
        {...props.trigger}
        disabled={props.trigger?.disabled === "" || props.trigger?.disabled}
        style={definedStyle(props.trigger?.style)}
        class={cn(
          "flex items-center gap-2 min-w-0 h-8 px-1.5 -mx-1.5 rounded-lg text-start text-sm transition-colors",
          open()
            ? "bg-fd-accent text-fd-accent-foreground"
            : "text-fd-muted-foreground hover:bg-fd-accent/60 hover:text-fd-accent-foreground",
          props.trigger?.class,
        )}
      >
        <TOCProgress class="shrink-0" />
        <ActiveHeading
          fallback={t("On this page")}
          activeClassName="text-fd-foreground"
        />
        <ChevronDownIcon
          class={cn(
            "size-3.5 shrink-0 transition-transform",
            open() && "rotate-180",
          )}
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        {...props.content}
        style={definedStyle(props.content?.style)}
        class={cn(
          "z-50 flex flex-col w-88 max-w-(--available-width) max-h-[min(28rem,var(--available-height))] p-3 rounded-2xl border bg-fd-popover text-fd-popover-foreground shadow-xl outline-hidden origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:opacity-0 data-starting-style:scale-95 data-ending-style:opacity-0 data-ending-style:scale-95 motion-reduce:transition-none",
          props.content?.class,
        )}
      >
        {props.header}
        <TOCList
          {...props}
          style={props.style ?? "block"}
          class="py-1"
          onSelect={() => {
            setOpen(false);
          }}
        />
        {props.footer}
      </PopoverContent>
    </Popover>
  );
}

export type { TOCDropdownProps };
export { TOCDropdown };
