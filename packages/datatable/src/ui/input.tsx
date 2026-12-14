import type { JSX } from "@solidjs/web";

import { cn } from "cn";
import { omit } from "solid-js";

type InputProps = JSX.InputHTMLAttributes<HTMLInputElement> & {
  /** Defaults to `md`. */
  size?: "md" | "sm";
};

const BASE =
  "w-full min-w-0 rounded-md border border-fd-border bg-fd-background text-fd-foreground transition-colors outline-none placeholder:text-fd-muted-foreground focus-visible:border-fd-ring focus-visible:ring-2 focus-visible:ring-fd-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

const SIZES = {
  md: "h-8 px-2.5 text-sm",
  sm: "h-7 px-2 text-xs",
} as const;

/** Text input styled like the fumadocs search field. */
function Input(props: InputProps): JSX.Element {
  const rest = omit(props, "class", "size", "type");
  return (
    <input
      class={cn(BASE, SIZES[props.size ?? "md"], props.class)}
      data-slot="input"
      type={props.type ?? "text"}
      {...rest}
    />
  );
}

export { Input, type InputProps };
