import type { JSX } from "@solidjs/web";

import { createSignal, createEffect, Show } from "solid-js";

import { useSidebar } from "./context";

interface SidebarContentState {
  ref: (element: HTMLElement) => void;
  collapsed: boolean;
  hovered: boolean;
  onPointerEnter: (event: PointerEvent) => void;
  onPointerLeave: (event: PointerEvent) => void;
}

/**
 * Renders the desktop sidebar, with the handlers that reveal a collapsed one.
 */
function SidebarContent(props: {
  children: (state: SidebarContentState) => JSX.Element;
}): JSX.Element {
  const sidebar = useSidebar();
  const [hover, setHover] = createSignal(false);
  let element!: HTMLElement;
  let timer!: ReturnType<typeof setTimeout> | undefined;

  createEffect(
    () => sidebar.collapsed && sidebar.mode === "full",
    () => {
      setHover(false);
      return () => {
        globalThis.clearTimeout(timer);
      };
    },
  );

  function shouldIgnoreHover(e: PointerEvent): boolean {
    return (
      !sidebar.collapsed ||
      e.pointerType === "touch" ||
      element.getAnimations().length > 0
    );
  }

  const state: SidebarContentState = {
    ref(el) {
      element = el;
    },
    get collapsed() {
      return sidebar.collapsed;
    },
    get hovered() {
      // The remote tree cursor peeks a collapsed sidebar open.
      return hover() || sidebar.cursor !== undefined;
    },
    onPointerEnter(e) {
      if (shouldIgnoreHover(e)) {
        return;
      }
      globalThis.clearTimeout(timer);
      setHover(true);
    },
    onPointerLeave(e) {
      if (shouldIgnoreHover(e)) {
        return;
      }
      globalThis.clearTimeout(timer);
      // Delay closing near the edge of the viewport.
      timer = globalThis.setTimeout(
        () => {
          setHover(false);
        },
        Math.min(e.clientX, document.body.clientWidth - e.clientX) > 100
          ? 0
          : 500,
      );
    },
  };
  return <Show when={sidebar.mode === "full"}>{props.children(state)}</Show>;
}

export { SidebarContent };
