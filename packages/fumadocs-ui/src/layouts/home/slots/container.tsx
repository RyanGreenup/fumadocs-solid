import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "@/utils/cn";

/** The main element of the home layout. */
export function Container(props: ComponentProps<"main">): JSX.Element {
  return (
    <main
      id="nd-home-layout"
      {...props}
      class={cn("flex flex-1 flex-col [--fd-layout-width:1400px]", props.class)}
    />
  );
}
