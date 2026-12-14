import type { ComponentProps } from "@solidjs/web";

import { cn } from "@/utils/cn";

export function Container(props: ComponentProps<"main">) {
  return (
    <main
      id="nd-home-layout"
      {...props}
      class={cn("flex flex-1 flex-col [--fd-layout-width:1400px]", props.class)}
    />
  );
}
