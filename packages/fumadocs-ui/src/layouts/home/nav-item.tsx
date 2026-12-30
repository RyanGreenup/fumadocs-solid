import type { JSX } from "@solidjs/web";

import { NavigationMenuLink } from "@ui-sdk/solid/navigation-menu";
import { Show, For, createMemo, omit } from "solid-js";

import type { LinkItemType } from "@/layouts/shared";

import { Link } from "@/framework";
import { LinkItem } from "@/layouts/shared";

import {
  NavbarMenu,
  NavbarMenuTrigger,
  NavbarMenuContent,
  NavbarMenuLink,
  navItemVariants,
} from "./navbar";

/** Renders a link, menu or custom item in the navbar. */
function renderNavItem(item: LinkItemType, classes?: string): JSX.Element {
  if (item.type === "custom") {
    return <>{item.children}</>;
  }
  if (item.type === "menu") {
    return (
      <NavbarMenu class={classes}>
        <Show
          when={item.url}
          fallback={<NavbarMenuTrigger>{item.text}</NavbarMenuTrigger>}
        >
          <NavbarMenuTrigger
            render={(part) => (
              <Link {...part} href={item.url} external={item.external} />
            )}
          >
            {item.text}
          </NavbarMenuTrigger>
        </Show>
        <NavbarMenuContent>
          <For each={item.items}>
            {(child) => {
              if (child.type === "custom") {
                return <>{child.children}</>;
              }
              const menuProps = createMemo(
                () => omit(child.menu ?? {}, "banner", "children", "href"),
                { lazy: true },
              );
              return (
                <NavbarMenuLink
                  external={child.external}
                  {...menuProps()}
                  href={
                    typeof child.menu?.href === "string"
                      ? child.menu.href
                      : child.url
                  }
                >
                  {child.menu?.children ?? (
                    <>
                      <Show
                        when={child.menu?.banner === undefined}
                        fallback={child.menu?.banner}
                      >
                        <Show when={child.icon}>
                          <div class="w-fit rounded-md border bg-fd-muted p-1 [&_svg]:size-4">
                            {child.icon}
                          </div>
                        </Show>
                      </Show>
                      <p class="text-base font-medium">{child.text}</p>
                      <p class="text-sm text-fd-muted-foreground empty:hidden">
                        {child.description}
                      </p>
                    </>
                  )}
                </NavbarMenuLink>
              );
            }}
          </For>
        </NavbarMenuContent>
      </NavbarMenu>
    );
  }

  return (
    <NavbarMenu class={classes}>
      <NavigationMenuLink
        render={(part) => <LinkItem {...part} item={item} />}
        aria-label={item.type === "icon" ? item.label : undefined}
        class={navItemVariants({ variant: item.type })}
      >
        {item.type === "icon" ? item.icon : item.text}
      </NavigationMenuLink>
    </NavbarMenu>
  );
}

export { renderNavItem };
