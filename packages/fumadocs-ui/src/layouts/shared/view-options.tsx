import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDown, ExternalLink } from "@lucide/solid";
import { createMemo, omit, For } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import {
  PopoverTrigger,
  Popover,
  PopoverContent,
} from "@/components/ui/popover";
import { usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import type { ViewOptions } from "./view-items";

import { viewItems } from "./view-items";

/**
 * see https://fumadocs.dev/docs/integrations/llms#page-actions to customize.
 */
function ViewOptionsPopover(
  props: Omit<ComponentProps<typeof PopoverTrigger>, "children"> &
    ViewOptions & { children?: JSX.Element },
): JSX.Element {
  const pathname = usePathname();
  // Reading the route here refreshes the items after a navigation.
  const items = createMemo(() => viewItems(props, pathname()), { lazy: true });

  const rest = omit(
    props,
    "githubUrl",
    "markdownUrl",
    "pageUrl",
    "class",
    "children",
  );
  return (
    <Popover>
      <PopoverTrigger
        shortcut="m"
        {...rest}
        class={(state) =>
          cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            "gap-2 data-open:bg-fd-accent data-open:text-fd-accent-foreground",
            typeof props.class === "function"
              ? props.class(state)
              : props.class,
          )
        }
      >
        {props.children ?? t("Open")}
        <ChevronDown class="size-3.5 text-fd-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent class="flex flex-col">
        <For each={items()}>
          {(item) => (
            <a
              href={item.href}
              rel="noreferrer noopener"
              target="_blank"
              class="text-sm p-2 rounded-lg inline-flex items-center gap-2 hover:text-fd-accent-foreground hover:bg-fd-accent [&_svg]:size-4"
            >
              {item.icon}
              {item.title}
              <ExternalLink class="text-fd-muted-foreground size-3.5 ms-auto" />
            </a>
          )}
        </For>
      </PopoverContent>
    </Popover>
  );
}

export { ViewOptionsPopover };
