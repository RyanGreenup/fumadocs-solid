import type { ComponentProps } from "@solidjs/web";

import { createMemo } from "solid-js";

import { cn } from "@/utils/cn";

import { useDocsLayout } from "..";

export function Container(props: ComponentProps<"div">) {
  const { slots } = useDocsLayout();
  const sidebar = createMemo(() => slots.sidebar.useSidebar());
  const style = () => {
    const custom = props.style;
    const grid = {
      "grid-template": `"sidebar sidebar header toc toc"
"sidebar sidebar toc-popover toc toc"
"sidebar sidebar tabs toc toc"
"sidebar sidebar main toc toc" 1fr / minmax(min-content, 1fr) var(--fd-sidebar-col) minmax(0, calc(var(--fd-layout-width,97rem) - var(--fd-sidebar-width) - var(--fd-toc-width))) var(--fd-toc-width) minmax(min-content, 1fr)`,
      "--fd-docs-row-1": "var(--fd-banner-height, 0px)",
      "--fd-docs-row-2": "calc(var(--fd-docs-row-1) + var(--fd-header-height))",
      "--fd-docs-row-3":
        "calc(var(--fd-docs-row-2) + var(--fd-toc-popover-height))",
      "--fd-sidebar-col": sidebar().collapsed
        ? "0px"
        : "var(--fd-sidebar-width)",
    };
    if (typeof custom === "string") {
      return (
        Object.entries(grid)
          .map(([key, value]) => `${key}:${value};`)
          .join("") + custom
      );
    }
    return custom ? Object.assign(grid, custom) : grid;
  };

  return (
    <div
      id="nd-docs-layout"
      data-sidebar-collapsed={String(sidebar().collapsed)}
      {...props}
      style={style()}
      class={cn(
        "grid overflow-x-clip min-h-(--fd-docs-height) [--fd-docs-height:100dvh] [--fd-header-height:0px] [--fd-toc-popover-height:0px] [--fd-sidebar-width:0px] [--fd-toc-width:0px] transition-[--fd-sidebar-col]",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}
