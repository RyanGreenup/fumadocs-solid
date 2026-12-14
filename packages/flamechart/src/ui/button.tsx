import type { JSX } from "@solidjs/web";

import { cn } from "cn";
import { omit } from "solid-js";

type ButtonSize = "default" | "icon-sm" | "icon-xs" | "sm";
type ButtonVariant = "default" | "ghost" | "outline";

interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Defaults to `default`. */
  size?: ButtonSize;
  /** Defaults to `default`. */
  variant?: ButtonVariant;
}

// The look of the fumadocs-ui buttons, from the fumadocs colour tokens
const BASE =
  "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-fd-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0";

const SIZES: Record<ButtonSize, string> = {
  default: "h-8 gap-1.5 px-3 text-sm [&_svg]:size-4",
  "icon-sm": "size-8 [&_svg]:size-4",
  "icon-xs": "size-6 [&_svg]:size-3.5",
  sm: "h-7 gap-1 px-2 text-xs [&_svg]:size-3.5",
};

const VARIANTS: Record<ButtonVariant, string> = {
  default: "bg-fd-primary text-fd-primary-foreground hover:bg-fd-primary/80",
  ghost: "hover:bg-fd-accent hover:text-fd-accent-foreground",
  outline:
    "border border-fd-border bg-fd-background hover:bg-fd-accent hover:text-fd-accent-foreground",
};

/** The classes of a button, for an element that must look like one. */
function buttonClass(options: {
  size?: ButtonSize | undefined;
  variant?: ButtonVariant | undefined;
}): string {
  return cn(
    BASE,
    SIZES[options.size ?? "default"],
    VARIANTS[options.variant ?? "default"],
  );
}

/** Button styled like the fumadocs-ui buttons. */
function Button(props: ButtonProps): JSX.Element {
  const rest = omit(props, "class", "size", "type", "variant");
  return (
    <button
      class={cn(
        buttonClass({ size: props.size, variant: props.variant }),
        props.class,
      )}
      data-slot="button"
      type={props.type ?? "button"}
      {...rest}
    />
  );
}

export { Button, buttonClass, type ButtonProps };
