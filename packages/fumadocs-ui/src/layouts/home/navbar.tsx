"use client";
import type { ComponentProps } from "react";

import {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuTrigger,
} from "@ui-sdk/react/navigation-menu";
import Link, { type LinkProps } from "fumadocs-core/link";

import { cn } from "@/utils/cn";

import { navItemVariants } from "./slots/header";

export function NavbarMenu({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuItem>) {
  return (
    <NavigationMenuItem className={cn("list-none", className)} {...props} />
  );
}

export function NavbarMenuContent({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuContent>) {
  return (
    <NavigationMenuContent
      {...props}
      className={cn(
        "absolute top-0 start-0 w-full p-3",
        "transition-[opacity,transform,translate] duration-(--duration) ease-(--easing)",
        "data-starting-style:opacity-0 data-ending-style:opacity-0",
        "data-starting-style:data-[motion=from-start]:-translate-x-1/2",
        "data-starting-style:data-[motion=from-end]:translate-x-1/2",
        "data-ending-style:data-[motion=to-end]:translate-x-1/2",
        "data-ending-style:data-[motion=to-start]:-translate-x-1/2",
        "grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    />
  );
}

export function NavbarMenuTrigger({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuTrigger>) {
  return (
    <NavigationMenuTrigger
      {...props}
      className={cn(navItemVariants(), "text-sm rounded-md", className)}
    />
  );
}

export function NavbarMenuLink(props: LinkProps) {
  return (
    <NavigationMenuLink
      render={
        <Link
          {...props}
          className={cn(
            "flex flex-col gap-2 rounded-lg border bg-fd-card p-3 transition-colors hover:bg-fd-accent/80 hover:text-fd-accent-foreground",
            props.className,
          )}
        >
          {props.children}
        </Link>
      }
    />
  );
}
