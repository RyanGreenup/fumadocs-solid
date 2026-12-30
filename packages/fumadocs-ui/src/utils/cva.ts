import { cva as base } from "class-variance-authority";

import { cn } from "./cn";

// Solid has no className merging at call sites, so variants resolve conflicts (p-1.5 vs p-2) here
export const cva: typeof base = (classes, config) => {
  const variants = base(classes, config);
  return (props) => cn(variants(props));
};
