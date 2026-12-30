import type { ComponentProps, JSX } from "@solidjs/web";

import {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuTrigger,
} from "@ui-sdk/solid/navigation-menu";
import { omit } from "solid-js";

import type { LinkProps } from "@/framework";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";
import { cva } from "@/utils/cva";
import { definedStyle } from "@/utils/defined-style";

export const navItemVariants = cva("[&_svg]:size-4", {
  variants: {
    variant: {
      main: "inline-flex items-center gap-1 p-2 text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground data-[active=true]:text-fd-primary",
      button: buttonVariants({ variant: "secondary", class: "gap-1.5" }),
      icon: buttonVariants({ variant: "ghost", size: "icon" }),
    },
  },
  defaultVariants: { variant: "main" },
});

/** An item of the navbar. */
export function NavbarMenu(
  props: ComponentProps<typeof NavigationMenuItem>,
): JSX.Element {
  return (
    <NavigationMenuItem
      {...props}
      class={(state) =>
        cn(
          "list-none",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** The panel that a navbar menu opens. */
export function NavbarMenuContent(
  props: ComponentProps<typeof NavigationMenuContent>,
): JSX.Element {
  return (
    <NavigationMenuContent
      {...props}
      class={(state) =>
        cn(
          "absolute top-0 start-0 w-full p-3",
          "transition-[opacity,transform,translate] duration-(--duration) ease-(--easing)",
          "data-starting-style:opacity-0 data-ending-style:opacity-0",
          "data-starting-style:data-[motion=from-start]:-translate-x-1/2",
          "data-starting-style:data-[motion=from-end]:translate-x-1/2",
          "data-ending-style:data-[motion=to-end]:translate-x-1/2",
          "data-ending-style:data-[motion=to-start]:-translate-x-1/2",
          "grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** The button that opens a navbar menu. */
export function NavbarMenuTrigger(
  props: ComponentProps<typeof NavigationMenuTrigger>,
): JSX.Element {
  return (
    <NavigationMenuTrigger
      {...props}
      class={(state) =>
        cn(
          navItemVariants(),
          "text-sm rounded-md",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** A card that links to a page, inside a navbar menu. */
export function NavbarMenuLink(props: LinkProps): JSX.Element {
  const rest = omit(props, "href", "prefetch", "external", "style");
  return (
    <NavigationMenuLink
      {...rest}
      style={definedStyle(props.style)}
      render={(part) => (
        <Link
          {...part}
          href={props.href}
          external={props.external}
          prefetch={props.prefetch}
        />
      )}
      class={cn(
        "flex flex-col gap-2 rounded-lg border bg-fd-card p-3 transition-colors hover:bg-fd-accent/80 hover:text-fd-accent-foreground",
        props.class,
      )}
    />
  );
}
