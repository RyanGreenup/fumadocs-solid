import type { ComponentProps } from "@solidjs/web";

import { cn } from "@/utils/cn";

export function Container(props: ComponentProps<"div">) {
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
