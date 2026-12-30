import type { ComponentProps, JSX } from "@solidjs/web";

import { cn } from "@/utils/cn";

/** The element around the sidebar, header and page of the layout. */
export function Container(props: ComponentProps<"div">): JSX.Element {
  return (
    <div
      id="nd-flux-layout"
      {...props}
      class={cn(
        "flex flex-col items-center pb-24 overflow-x-clip",
        props.class,
      )}
    />
  );
}
