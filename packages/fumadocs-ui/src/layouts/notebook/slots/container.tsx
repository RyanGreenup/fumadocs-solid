import type { ComponentProps } from "@solidjs/web";

import { createMemo } from "solid-js";

import { cn } from "@/utils/cn";

import { useNotebookLayout } from "../client";

export function Container(props: ComponentProps<"div">) {
  const layout = useNotebookLayout();
  const sidebar = createMemo(() => layout.slots.sidebar.useSidebar());
  const pageCol =
    "calc(var(--fd-layout-width,97rem) - var(--fd-sidebar-col) - var(--fd-toc-col))";
  const aiChatOpen = () =>
    layout.props.aiChat?.open && "panel" in layout.props.aiChat;
  const style = () => {
    const firstRow =
      layout.props.nav?.mode === "top"
        ? '". header header header ."'
        : '"sidebar sidebar header header ."';
    const grid = {
      "grid-template": `${firstRow}
        "sidebar sidebar toc-popover toc-popover ."
        "sidebar sidebar main toc ." 1fr / minmax(min-content, 1fr) var(--fd-sidebar-col) minmax(0, ${pageCol}) var(--fd-toc-col) minmax(min-content, 1fr)`,
      "--fd-docs-row-1": "var(--fd-banner-height, 0px)",
      "--fd-docs-row-2": "calc(var(--fd-docs-row-1) + var(--fd-header-height))",
      "--fd-docs-row-3":
        "calc(var(--fd-docs-row-2) + var(--fd-toc-popover-height))",
      "--fd-sidebar-col": sidebar().collapsed
        ? "0px"
        : "var(--fd-sidebar-width)",
    };
    const custom = props.style;
    if (!custom) return grid;
    if (typeof custom !== "string") return { ...grid, ...custom };
    return (
      Object.entries(grid)
        .map(([key, value]) => `${key}:${value};`)
        .join("") + custom
    );
  };

  return (
    <div
      id="nd-notebook-layout"
      data-sidebar-collapsed={String(sidebar().collapsed)}
      {...props}
      style={style()}
      class={cn(
        "grid overflow-x-clip min-h-(--fd-docs-height) auto-cols-auto auto-rows-auto [--fd-docs-height:100dvh] [--fd-header-height:0px] [--fd-toc-popover-height:0px] [--fd-sidebar-width:0px] [--fd-toc-width:0px] [--fd-toc-col:max(var(--fd-toc-width),var(--fd-ai-chat-col))] [transition:--fd-sidebar-col_150ms,--fd-ai-chat-col_300ms_ease-in-out]",
        aiChatOpen() && "xl:[--fd-ai-chat-col:var(--fd-ai-chat-width)]",
        props.class,
      )}
    >
      {props.children}
    </div>
  );
}
