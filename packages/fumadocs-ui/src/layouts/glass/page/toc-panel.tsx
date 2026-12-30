import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import {
  createSignal,
  createEffect,
  createMemo,
  onSettled,
  For,
} from "solid-js";

import { useTOCItems, TOCItem } from "@/components/toc";
import { cn } from "@/utils/cn";
import { solidNode } from "@/utils/solid-node";

interface PanelHandlers {
  onFocusIn: (e: FocusEvent) => void;
  onFocusOut: (e: FocusEvent & { currentTarget: HTMLElement }) => void;
  onPointerDown: (e: PointerEvent) => void;
  onPointerEnter: (e: PointerEvent) => void;
  onPointerLeave: (e: PointerEvent) => void;
}

interface PanelState {
  open: Accessor<boolean>;
  /** Whether the panel is still changing size. */
  inAnimation: Accessor<boolean>;
  close: () => void;
  handlers: PanelHandlers;
}

/** Whether a signal changed less than 300ms ago. */
function useAnimating(open: Accessor<boolean>): Accessor<boolean> {
  const [inAnimation, setInAnimation] = createSignal(false);
  createEffect(
    open,
    () => {
      setInAnimation(true);
      const timer = globalThis.setTimeout(() => {
        setInAnimation(false);
      }, 300);
      return () => {
        globalThis.clearTimeout(timer);
      };
    },
    { defer: true },
  );
  return inAnimation;
}

/** Opens the panel for a mouse over it, a touch on it or keyboard focus inside it. */
function usePanel(): PanelState {
  const [hover, setHover] = createSignal(false);
  const [mobileOpen, setMobileOpen] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const open = createMemo(() => hover() || mobileOpen() || focused());
  let exitTimer!: ReturnType<typeof setTimeout>;
  onSettled(() => () => {
    globalThis.clearTimeout(exitTimer);
  });

  return {
    open,
    inAnimation: useAnimating(open),
    close() {
      setMobileOpen(false);
    },
    handlers: {
      onFocusIn(e) {
        if (e.target instanceof Element && e.target.matches(":focus-visible")) {
          setFocused(true);
        }
      },
      onFocusOut(e) {
        const inside =
          e.relatedTarget instanceof Node &&
          e.currentTarget.contains(e.relatedTarget);
        if (!inside) {
          setFocused(false);
        }
      },
      onPointerDown(e) {
        if (e.pointerType === "touch" || e.pointerType === "pen") {
          setMobileOpen(true);
        }
      },
      onPointerEnter(e) {
        if (e.pointerType === "mouse") {
          globalThis.clearTimeout(exitTimer);
          setHover(true);
        }
      },
      onPointerLeave(e) {
        if (hover() && e.pointerType === "mouse") {
          globalThis.clearTimeout(exitTimer);
          exitTimer = globalThis.setTimeout(
            () => {
              setHover(false);
            },
            // If the pointer leaves the window, use a longer timeout
            window.innerWidth - e.clientX < 30 ? 700 : 50,
          );
        }
      },
    },
  };
}

/** The headings, shown as lines until the panel opens. */
function TOCPanel(props: { panel: PanelState }): JSX.Element {
  return (
    <div
      class={cn(
        "grid grid-cols-1 transition-[grid-template-rows]",
        props.panel.open()
          ? "[--row:calc(6*var(--spacing))]"
          : "[--row:calc(3*var(--spacing))] xl:[@media(hover:none)]:[--row:calc(6*var(--spacing))]",
        (!props.panel.open() || props.panel.inAnimation()) &&
          "pointer-events-none xl:[@media(hover:none)]:pointer-events-auto",
      )}
      style={{
        "grid-template-rows": `repeat(${useTOCItems().length}, var(--row))`,
      }}
    >
      <For each={useTOCItems()}>
        {(item) => (
          <TOCItem
            href={item.url}
            class="group prose prose-xs flex items-center gap-2 text-fd-muted-foreground transition-colors data-[active=true]:text-fd-primary data-[active=false]:hover:text-fd-accent-foreground xl:flex-row-reverse"
            onClick={() => {
              props.panel.close();
            }}
            autoScroll={props.panel.open() && !props.panel.inAnimation()}
          >
            <div
              class={cn(
                "shrink-0 bg-fd-muted-foreground/50 rounded-full size-1 transition-[background-color,width,height] group-data-[active=true]:bg-fd-primary",
                props.panel.open()
                  ? "w-(--width) h-px"
                  : "transition-[width,height] duration-300 xl:[@media(hover:none)]:w-(--width) xl:[@media(hover:none)]:h-px",
              )}
              style={{
                "--width": `calc(pow(${item.depth}, 1.5) * var(--spacing))`,
              }}
            />
            <span
              class={cn(
                "truncate transition-opacity opacity-0",
                props.panel.open()
                  ? "opacity-100"
                  : "xl:[@media(hover:none)]:opacity-100",
              )}
            >
              {solidNode(item.title)}
            </span>
          </TOCItem>
        )}
      </For>
    </div>
  );
}

export { usePanel, TOCPanel };
