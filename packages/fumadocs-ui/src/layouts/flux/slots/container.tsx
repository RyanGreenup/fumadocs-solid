"use client";

import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

export function Container(props: ComponentProps<"div">) {
  return (
    <div
      id="nd-flux-layout"
      {...props}
      className={cn(
        "flex flex-col items-center pb-24 overflow-x-clip",
        props.className,
      )}
    />
  );
}
