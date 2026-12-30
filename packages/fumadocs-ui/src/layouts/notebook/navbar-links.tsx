import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { ChevronDown } from "@lucide/solid";
import { createSignal, createUniqueId, For, onSettled, Show } from "solid-js";

import type { LinkItemType, MenuItemType } from "@/layouts/shared";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Link, usePathname } from "@/framework";
import { isLinkItemActive, LinkItem } from "@/layouts/shared";

interface HoverOpen {
  open: Accessor<boolean>;
  close: () => void;
  onOpenChange: (value: boolean) => void;
  onPointerEnter: (e: PointerEvent) => void;
  onPointerLeave: (e: PointerEvent) => void;
}

/** Opens a menu while a mouse or pen is over it, shortly after it enters or leaves. */
function useHoverOpen(): HoverOpen {
  const [open, setOpen] = createSignal(false);
  let timeout!: ReturnType<typeof setTimeout>;
  let freezeUntil = 0;
  onSettled(() => () => {
    globalThis.clearTimeout(timeout);
  });

  function delaySetOpen(e: PointerEvent, value: boolean): void {
    if (e.pointerType === "touch") {
      return;
    }
    globalThis.clearTimeout(timeout);
    timeout = globalThis.setTimeout(() => {
      setOpen(value);
      freezeUntil = Date.now() + 300;
    }, 50);
  }
  return {
    open,
    close() {
      setOpen(false);
    },
    onOpenChange(value) {
      if (Date.now() >= freezeUntil) {
        setOpen(value);
      }
    },
    onPointerEnter(e) {
      delaySetOpen(e, true);
    },
    onPointerLeave(e) {
      delaySetOpen(e, false);
    },
  };
}

/** The links inside a menu. A touch on one closes the menu. */
function MenuItems(props: {
  items: MenuItemType["items"];
  close: () => void;
}): JSX.Element {
  return (
    <For each={props.items}>
      {(child) => (
        <Show
          when={child.type === "custom" ? undefined : child}
          keyed
          fallback={child.type === "custom" ? child.children : undefined}
        >
          {(link) => (
            <LinkItem
              item={link}
              class="inline-flex items-center gap-2 rounded-md p-2 transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground data-[active=true]:text-fd-primary [&_svg]:size-4"
              onClick={() => {
                if (
                  "ontouchstart" in globalThis ||
                  navigator.maxTouchPoints > 0
                ) {
                  props.close();
                }
              }}
            >
              {link.icon}
              {link.text}
            </LinkItem>
          )}
        </Show>
      )}
    </For>
  );
}

function NavbarLinkItemMenu(props: { item: MenuItemType }): JSX.Element {
  const hover = useHoverOpen();
  const pathname = usePathname();
  const linkId = createUniqueId();
  const hasUrl = (): boolean =>
    props.item.url !== undefined && props.item.url !== "";

  return (
    <Popover open={hover.open()} onOpenChange={hover.onOpenChange}>
      <div
        class="inline-flex items-center gap-1.5 p-1 rounded-md text-sm text-fd-muted-foreground transition-colors has-data-[active=true]:text-fd-primary data-open:text-fd-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring"
        data-open={hover.open() ? "" : undefined}
        onPointerEnter={hover.onPointerEnter}
        onPointerLeave={hover.onPointerLeave}
      >
        <Show when={props.item.url}>
          <Link
            id={linkId}
            href={props.item.url}
            external={props.item.external}
            data-active={String(isLinkItemActive(props.item, pathname()))}
          >
            {props.item.text}
          </Link>
        </Show>
        <PopoverTrigger
          class="inline-flex items-center gap-1.5 data-open:text-fd-accent-foreground"
          aria-labelledby={hasUrl() ? linkId : undefined}
        >
          {!hasUrl() && props.item.text}
          <ChevronDown class="size-3" />
        </PopoverTrigger>
      </div>
      <PopoverContent
        class="flex flex-col p-1 text-fd-muted-foreground text-start"
        onPointerEnter={hover.onPointerEnter}
        onPointerLeave={hover.onPointerLeave}
      >
        <MenuItems items={props.item.items} close={hover.close} />
      </PopoverContent>
    </Popover>
  );
}

/** A text link, menu or custom item in the navbar. */
export function NavbarLinkItem(props: { item: LinkItemType }): JSX.Element {
  return (
    <Show when={props.item} keyed>
      {(item) => {
        if (item.type === "custom") {
          return item.children;
        }
        if (item.type === "menu") {
          return <NavbarLinkItemMenu item={item} />;
        }
        return (
          <LinkItem
            item={item}
            class="text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground data-[active=true]:text-fd-primary"
          >
            {item.text}
          </LinkItem>
        );
      }}
    </Show>
  );
}
