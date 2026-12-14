import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDown, Languages } from "@lucide/solid";
import {
  NavigationMenu,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuViewport,
} from "@ui-sdk/solid/navigation-menu";
import { Separator } from "@ui-sdk/solid/separator";
import {
  createEffect,
  createSignal,
  dynamicComponent,
  For,
  omit,
} from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Link } from "@/framework";
import { type LinkItemType, LinkItem } from "@/layouts/shared";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { useIsScrollTop } from "@/utils/use-is-scroll-top";

import { useHomeLayout } from "..";
import {
  NavbarMenu,
  NavbarMenuContent,
  NavbarMenuLink,
  NavbarMenuTrigger,
  navItemVariants,
} from "../navbar";

export { navItemVariants };

export function Header(props: ComponentProps<"header">) {
  const layout = useHomeLayout();
  const { slots } = layout;
  const NavTitle = dynamicComponent(() => slots.navTitle);
  const Search = dynamicComponent(
    () => slots.searchTrigger && slots.searchTrigger.full,
  );
  const SmallSearch = dynamicComponent(
    () => slots.searchTrigger && slots.searchTrigger.sm,
  );
  const Theme = dynamicComponent(() => slots.themeSwitch);
  const Language = dynamicComponent(
    () => slots.languageSelect && slots.languageSelect.root,
  );
  const LanguageText = dynamicComponent(
    () => slots.languageSelect && slots.languageSelect.text,
  );
  let header!: HTMLElement;
  const [open, setOpen] = createSignal(false);
  const [menuValue, setMenuValue] = createSignal<string | null>(null);
  const close = () => {
    setOpen(false);
  };
  const isTop = useIsScrollTop({
    get enabled() {
      return layout.props.nav?.transparentMode === "top";
    },
  });
  const transparent = () => {
    const mode = layout.props.nav?.transparentMode;
    return mode === "top" ? (isTop() ?? true) : mode === "always";
  };

  createEffect(open, (visible) => {
    if (!visible) return;
    const outside = (event: MouseEvent) => {
      if (!event.composedPath().includes(header)) close();
    };
    window.addEventListener("click", outside);
    return () => window.removeEventListener("click", outside);
  });

  return (
    <Collapsible
      open={open()}
      onOpenChange={setOpen}
      render={(part) => (
        <header
          id="nd-nav"
          {...omit(props, "children", "ref")}
          {...part}
          ref={[
            (node) => {
              header = node;
            },
            props.ref,
            part.ref,
          ]}
          class={cn("sticky h-14 top-0 z-40", props.class)}
        />
      )}
    >
      <NavigationMenu
        aria-label="Main"
        value={menuValue()}
        onValueChange={setMenuValue}
        class={cn(
          "block backdrop-blur-lg border-b transition-[box-shadow,background-color,border-radius]",
          open() && "max-lg:shadow-lg max-lg:rounded-b-2xl",
          (open() || !transparent() || menuValue() !== null) &&
            "bg-fd-background/80",
        )}
      >
        <NavigationMenuList
          render={(part) => <div {...part} />}
          class="flex h-14 w-full mx-auto max-w-(--fd-layout-width) items-center px-4"
        >
          <NavTitle class="inline-flex items-center gap-2.5 font-semibold" />
          {layout.props.nav?.children}
          <ul class="flex flex-row items-center gap-2 px-6 max-sm:hidden">
            <For each={layout.navItems.filter((item) => !isSecondary(item))}>
              {(item) => renderNavItem(item, "text-sm")}
            </For>
          </ul>
          <div class="flex flex-row items-center justify-end gap-1.5 flex-1 max-lg:hidden">
            <Search
              hideIfDisabled
              class="w-full rounded-full ps-2.5 max-w-[240px]"
            />
            <Theme />
            <Language>
              <Languages class="size-5" />
            </Language>
            <ul class="flex flex-row gap-2 items-center empty:hidden">
              <For each={layout.navItems.filter(isSecondary)}>
                {(item) =>
                  renderNavItem(
                    item,
                    item.type === "icon"
                      ? "-mx-1 first:ms-0 last:me-0"
                      : undefined,
                  )
                }
              </For>
            </ul>
          </div>
          <div class="flex flex-row items-center ms-auto -me-1.5 lg:hidden">
            <SmallSearch hideIfDisabled class="p-2" />
            <CollapsibleTrigger
              aria-label={t("Toggle Menu", { note: "aria-label" })}
              class={buttonVariants({ size: "icon", variant: "ghost" })}
              onPointerEnter={() => {
                if (layout.props.nav?.enableHoverToOpen) setOpen(true);
              }}
            >
              <ChevronDown
                class={cn("transition-transform", open() && "rotate-180")}
              />
            </CollapsibleTrigger>
          </div>
        </NavigationMenuList>
        <CollapsibleContent class="mx-auto max-w-(--fd-layout-width) lg:hidden">
          <div class="flex flex-col pt-2 p-4 sm:flex-row sm:items-center sm:justify-end">
            <For each={layout.menuItems.filter((item) => !isSecondary(item))}>
              {(item) => renderMobileItem(item, close, "sm:hidden")}
            </For>
            <div class="-ms-1.5 flex flex-row items-center gap-2 max-sm:mt-2">
              <For each={layout.menuItems.filter(isSecondary)}>
                {(item) =>
                  renderMobileItem(
                    item,
                    close,
                    item.type === "icon" ? "-mx-1 first:ms-0" : undefined,
                  )
                }
              </For>
              <Separator class="flex-1" />
              <Language>
                <Languages class="size-5" />
                <LanguageText />
                <ChevronDown class="size-3 text-fd-muted-foreground" />
              </Language>
              <Theme />
            </div>
          </div>
        </CollapsibleContent>
        <NavigationMenuViewport
          side="bottom"
          anchor="#nd-nav"
          sideOffset={0}
          collisionPadding={5}
          class="z-40 relative box-border border h-(--viewport-height) w-(--anchor-width) max-w-(--available-width) overflow-hidden rounded-xl bg-fd-popover/80 text-fd-popover-foreground backdrop-blur-md shadow-lg transition-[opacity,width,height] duration-(--duration) ease-(--easing) data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:opacity-0"
          style={{
            "--duration": "0.35s",
            "--easing": "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </NavigationMenu>
    </Collapsible>
  );
}

function isSecondary(item: LinkItemType): boolean {
  return "secondary" in item && item.secondary != null
    ? item.secondary
    : item.type === "icon";
}

function renderNavItem(item: LinkItemType, classes?: string) {
  if (item.type === "custom") return <>{item.children}</>;
  if (item.type === "menu") {
    return (
      <NavbarMenu class={classes}>
        {item.url ? (
          <NavbarMenuTrigger
            render={(part) => (
              <Link {...part} href={item.url} external={item.external} />
            )}
          >
            {item.text}
          </NavbarMenuTrigger>
        ) : (
          <NavbarMenuTrigger>{item.text}</NavbarMenuTrigger>
        )}
        <NavbarMenuContent>
          <For each={item.items}>
            {(child) => {
              if (child.type === "custom") return <>{child.children}</>;
              return (
                <NavbarMenuLink
                  external={child.external}
                  {...omit(child.menu ?? {}, "banner", "children", "href")}
                  href={
                    typeof child.menu?.href === "string"
                      ? child.menu.href
                      : child.url
                  }
                >
                  {child.menu?.children ?? (
                    <>
                      {child.menu?.banner !== undefined
                        ? child.menu.banner
                        : child.icon && (
                            <div class="w-fit rounded-md border bg-fd-muted p-1 [&_svg]:size-4">
                              {child.icon}
                            </div>
                          )}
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

const mobileLinks = {
  main: "inline-flex items-center gap-2 py-1.5 transition-colors hover:text-fd-muted-foreground data-[active=true]:font-medium data-[active=true]:text-fd-primary [&_svg]:size-4",
  icon: buttonVariants({ size: "icon", variant: "ghost" }),
  button: buttonVariants({
    variant: "secondary",
    class: "gap-1.5 [&_svg]:size-4",
  }),
};

function renderMobileItem(
  item: LinkItemType,
  close: () => void,
  classes?: string,
): JSX.Element {
  if (item.type === "custom")
    return <div class={cn("grid", classes)}>{item.children}</div>;
  if (item.type === "menu") {
    return (
      <div class={cn("mb-4 flex flex-col", classes)}>
        <p class="mb-1 text-sm text-fd-muted-foreground">
          {item.url ? (
            <Link href={item.url} external={item.external} onClick={close}>
              {item.icon}
              {item.text}
            </Link>
          ) : (
            <>
              {item.icon}
              {item.text}
            </>
          )}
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
