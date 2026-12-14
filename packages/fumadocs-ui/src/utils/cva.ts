import { cva as base } from "class-variance-authority";

import { cn } from "./cn";

// Solid has no className merging at call sites, so variants resolve conflicts (p-1.5 vs p-2) here
export const cva = ((...args: Parameters<typeof base>) => {
  const variants = base(...args);
  return (props?: Parameters<typeof variants>[0]) => cn(variants(props));
}) as typeof base;
