import type { JSX } from "@solidjs/web";

import { Show, For } from "solid-js";

import type { LinkItemType } from "@/layouts/shared";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/framework";
import { LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";

const mobileLinks = {
  main: "inline-flex items-center gap-2 py-1.5 transition-colors hover:text-fd-muted-foreground data-[active=true]:font-medium data-[active=true]:text-fd-primary [&_svg]:size-4",
  icon: buttonVariants({ size: "icon", variant: "ghost" }),
  button: buttonVariants({
    variant: "secondary",
    class: "gap-1.5 [&_svg]:size-4",
  }),
};

/** Renders a link, menu or custom item in the menu on narrow screens. */
function renderMobileItem(
  item: LinkItemType,
  close: () => void,
  classes?: string,
): JSX.Element {
  if (item.type === "custom") {
    return <div class={cn("grid", classes)}>{item.children}</div>;
  }
  if (item.type === "menu") {
    return (
      <div class={cn("mb-4 flex flex-col", classes)}>
        <p class="mb-1 text-sm text-fd-muted-foreground">
          <Show
            when={item.url}
            fallback={
              <>
                {item.icon}
                {item.text}
              </>
            }
          >
            <Link href={item.url} external={item.external} onClick={close}>
              {item.icon}
              {item.text}
            </Link>
          </Show>
        </p>
        <For each={item.items}>{(child) => renderMobileItem(child, close)}</For>
      </div>
    );
  }
  return (
    <LinkItem
      item={item}
      class={cn(mobileLinks[item.type ?? "main"], classes)}
      aria-label={item.type === "icon" ? item.label : undefined}
      onClick={close}
    >
      {item.icon}
      {item.type !== "icon" && item.text}
    </LinkItem>
  );
}

export { renderMobileItem };
