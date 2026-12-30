import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import {
  NavigationMenu,
  NavigationMenuViewport,
} from "@ui-sdk/solid/navigation-menu";
import { createSignal, createEffect, omit } from "solid-js";

import { Collapsible } from "@/components/ui/collapsible";
import { cn } from "@/utils/cn";
import { onOutsideClick } from "@/utils/outside-click";
import { useIsScrollTop } from "@/utils/use-is-scroll-top";

import { useHomeLayout } from "../context";
import { HeaderBar } from "../header-bar";

/** Whether the navbar has no background, by the layout's `transparentMode`. */
function useTransparent(): Accessor<boolean> {
  const layout = useHomeLayout();
  const isTop = useIsScrollTop({
    get enabled() {
      return layout.props.nav?.transparentMode === "top";
    },
  });
  return () => {
    const mode = layout.props.nav?.transparentMode;
    return mode === "top" ? (isTop() ?? true) : mode === "always";
  };
}

/** The navbar of the home layout. */
function Header(props: ComponentProps<"header">): JSX.Element {
  let header!: HTMLElement;
  const [open, setOpen] = createSignal(false);
  const [menuOpen, setMenuOpen] = createSignal(false);
  const transparent = useTransparent();

  createEffect(open, (visible) =>
    visible
      ? onOutsideClick(
          () => header,
          () => {
            setOpen(false);
          },
        )
      : undefined,
  );

  const rest = omit(props, "children", "ref");
  return (
    <Collapsible
      open={open()}
      onOpenChange={(value) => {
        setOpen(value);
      }}
      render={(part) => (
        <header
          id="nd-nav"
          {...rest}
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
        onValueChange={(value) => {
          setMenuOpen(value !== null);
        }}
        class={cn(
          "block backdrop-blur-lg border-b transition-[box-shadow,background-color,border-radius]",
          open() && "max-lg:shadow-lg max-lg:rounded-b-2xl",
          (open() || !transparent() || menuOpen()) && "bg-fd-background/80",
        )}
      >
        <HeaderBar
          open={open()}
          setOpen={(value) => {
            setOpen(value);
          }}
        />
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

export { Header };
export { navItemVariants } from "../navbar";
