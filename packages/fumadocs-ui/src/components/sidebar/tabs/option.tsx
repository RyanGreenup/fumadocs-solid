import type { ComponentProps, JSX } from "@solidjs/web";

import { Check, ChevronsUpDown } from "@lucide/solid";
import { PopoverTrigger } from "@ui-sdk/solid/popover";
import { omit, Show } from "solid-js";

import type { LayoutTab } from "@/layouts/shared";

import { Link } from "@/framework";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";

type TabTriggerProps = Omit<ComponentProps<"button">, "placeholder"> & {
  selected: LayoutTab | undefined;
  placeholder?: JSX.Element;
};

/** The button of a tabs dropdown, which shows the selected tab. */
function TabTrigger(props: TabTriggerProps): JSX.Element {
  const rest = omit(props, "selected", "placeholder", "children");
  return (
    <PopoverTrigger
      {...rest}
      style={definedStyle(props.style)}
      disabled={props.disabled === "" || props.disabled}
      class={cn(
        "flex items-center gap-2 rounded-lg p-2 border bg-fd-secondary/50 text-start text-fd-secondary-foreground transition-colors hover:bg-fd-accent data-open:bg-fd-accent data-open:text-fd-accent-foreground",
        props.class,
      )}
    >
      <Show when={props.selected} fallback={props.placeholder}>
        {(tab) => (
          <>
            <div class="size-9 shrink-0 empty:hidden md:size-5">
              {tab().icon}
            </div>
            <div>
              <p class="text-sm font-medium">{tab().title}</p>
              <p class="text-sm text-fd-muted-foreground empty:hidden md:hidden">
                {tab().description}
              </p>
            </div>
          </>
        )}
      </Show>
      <ChevronsUpDown class="shrink-0 ms-auto size-4 text-fd-muted-foreground" />
    </PopoverTrigger>
  );
}

/** A link to one tab of a tabs dropdown. */
function TabOption(props: {
  tab: LayoutTab;
  isSelected: boolean;
  onClick: () => void;
}): JSX.Element {
  return (
    <Link
      onClick={() => {
        props.onClick();
      }}
      {...props.tab.props}
      href={
        typeof props.tab.props?.href === "string"
          ? props.tab.props.href
          : props.tab.url
      }
      class={cn(
        "flex items-center gap-2 rounded-lg p-1.5 hover:bg-fd-accent hover:text-fd-accent-foreground",
        props.tab.props?.class,
      )}
    >
      <div class="shrink-0 size-9 md:mb-auto md:size-5 empty:hidden">
        {props.tab.icon}
      </div>
      <div>
        <p class="text-sm font-medium leading-none">{props.tab.title}</p>
        <p class="text-[0.8125rem] text-fd-muted-foreground mt-1 empty:hidden">
          {props.tab.description}
        </p>
      </div>
      <Check
        class={cn(
          "shrink-0 ms-auto size-3.5 text-fd-primary",
          !props.isSelected && "invisible",
        )}
      />
    </Link>
  );
}

export { TabOption, TabTrigger };
