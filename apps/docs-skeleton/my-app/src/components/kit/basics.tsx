import type { JSX } from "@solidjs/web";

import { Button as SdkButton } from "@ui-sdk/solid/button";
import { Separator as SdkSeparator } from "@ui-sdk/solid/separator";
import { buttonVariants } from "fumadocs-ui/components/ui/button";

import { cn } from "../../lib/cn";

const badgeVariants = {
  default: "border-transparent bg-fd-primary text-fd-primary-foreground",
  secondary: "border-transparent bg-fd-secondary text-fd-secondary-foreground",
  outline: "text-fd-foreground",
  info: "border-fd-info/40 bg-fd-info/10 text-[color-mix(in_oklab,var(--color-fd-info),var(--color-fd-foreground)_45%)]",
  success:
    "border-fd-success/40 bg-fd-success/10 text-[color-mix(in_oklab,var(--color-fd-success),var(--color-fd-foreground)_45%)]",
  warning:
    "border-fd-warning/40 bg-fd-warning/10 text-[color-mix(in_oklab,var(--color-fd-warning),var(--color-fd-foreground)_45%)]",
  danger:
    "border-fd-error/40 bg-fd-error/10 text-[color-mix(in_oklab,var(--color-fd-error),var(--color-fd-foreground)_45%)]",
} as const;

export interface BadgeProps {
  variant?: keyof typeof badgeVariants;
  class?: string;
  children?: JSX.Element;
}

/** A short label, like a version or a status, that sits in a line of text. */
export function Badge(props: BadgeProps): JSX.Element {
  return (
    <span
      class={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 align-middle text-xs font-medium whitespace-nowrap [&_svg]:size-3",
        badgeVariants[props.variant ?? "default"],
        props.class,
      )}
    >
      {props.children}
    </span>
  );
}

export interface ButtonProps {
  /** Makes the button a link to this address. */
  href?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md";
  disabled?: boolean;
  onClick?: JSX.EventHandler<HTMLElement, MouseEvent>;
  class?: string;
  children?: JSX.Element;
}

/** A button, or a link styled as one when it has an `href`. */
export function Button(props: ButtonProps): JSX.Element {
  return (
    <SdkButton
      class={cn(
        buttonVariants({ variant: props.variant ?? "primary" }),
        "not-prose gap-2 no-underline",
        props.size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2",
        props.class,
      )}
      disabled={props.disabled}
      onClick={props.onClick}
      render={
        props.href === undefined
          ? undefined
          : (p) => (
              <a {...p} href={props.href}>
                {p.children}
              </a>
            )
      }
    >
      {props.children}
    </SdkButton>
  );
}

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  class?: string;
}

/** A line between groups of content. Vertical ones sit in a row, like between buttons. */
export function Separator(props: SeparatorProps): JSX.Element {
  return (
    <SdkSeparator
      orientation={props.orientation ?? "horizontal"}
      render={
        props.orientation === "vertical" ? (p) => <span {...p} /> : undefined
      }
      class={cn(
        "shrink-0 bg-fd-border data-[orientation=horizontal]:my-6 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:mx-2 data-[orientation=vertical]:inline-block data-[orientation=vertical]:h-5 data-[orientation=vertical]:w-px data-[orientation=vertical]:align-middle",
        props.class,
      )}
    />
  );
}
