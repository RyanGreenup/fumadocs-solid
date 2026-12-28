import type { ComponentProps, JSX } from "@solidjs/web";

import { Text } from "@lucide/solid";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onSettled,
  Show,
} from "solid-js";

import { TOCItem, TOCScrollArea, useTOCItems } from "@/components/toc";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import { useGlassLayout } from "../..";

export { TOCProvider, type TOCProviderProps } from "@/components/toc";

export interface TOCProps {
  container?: ComponentProps<"div">;
  /**
   * Custom content in TOC container, before the main TOC
   */
  header?: JSX.Element;

  /**
   * Custom content in TOC container, after the main TOC
   */
  footer?: JSX.Element;
}

export function TOC(props: TOCProps) {
  const layout = useGlassLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  const [hover, setHover] = createSignal(false);
  const [mobileOpen, setMobileOpen] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [inAnimation, setInAnimation] = createSignal(false);
  const open = createMemo(() => hover() || mobileOpen() || focused());
  let exitTimer: number | undefined;
  onSettled(() => () => window.clearTimeout(exitTimer));
  createEffect(
    open,
    () => {
      setInAnimation(true);
      const timer = window.setTimeout(() => setInAnimation(false), 300);
      return () => window.clearTimeout(timer);
    },
    { defer: true },
  );

  function TOCPanel() {
    return (
      <div
        class={cn(
          "grid grid-cols-1 transition-[grid-template-rows]",
          open()
            ? "[--row:calc(6*var(--spacing))]"
            : "[--row:calc(3*var(--spacing))] xl:[@media(hover:none)]:[--row:calc(6*var(--spacing))]",
          (!open() || inAnimation()) &&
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
              onClick={() => setMobileOpen(false)}
              autoScroll={open() && !inAnimation()}
            >
              <div
                class={cn(
                  "shrink-0 bg-fd-muted-foreground/50 rounded-full size-1 transition-[background-color,width,height] group-data-[active=true]:bg-fd-primary",
                  open()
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
                  open()
                    ? "opacity-100"
                    : "xl:[@media(hover:none)]:opacity-100",
                )}
              >
                {item.title as JSX.Element}
              </span>
            </TOCItem>
          )}
        </For>
      </div>
    );
  }

  return (
    <Show when={useTOCItems().length > 0 || header() || footer()}>
      <div
        class={cn(
          "fixed inset-0 z-10 backdrop-blur-sm transition-opacity duration-300 [mask-image:radial-gradient(circle_at_center_right,white,white_200px,transparent_500px)] xl:hidden",
          !open() && "opacity-0 pointer-events-none",
        )}
        onClick={() => setMobileOpen(false)}
      />
      <TOCScrollArea
        id="nd-toc"
        role="navigation"
        aria-labelledby="nd-toc-title"
        {...props.container}
        style={props.container?.style || undefined}
        class={cn(
          "z-10 grid transition-[width,padding] duration-300 [grid-area:right]",
          layout.props.aiChat?.open &&
            "panel" in layout.props.aiChat &&
            "invisible",
          "xl:sticky xl:top-10 xl:h-[calc(100dvh---spacing(10))] md:layout:[--fd-right-width:12px] xl:layout:[--fd-right-width:240px] xl:items-center xl:pe-4",
          "max-xl:fixed max-xl:top-1/2 max-xl:-translate-y-1/2 max-xl:end-1 max-xl:bg-fd-popover max-xl:text-fd-popover-foreground max-xl:border max-xl:rounded-xl max-xl:shadow-md max-xl:mask-none max-xl:max-h-[calc(100dvh---spacing(32))] max-xl:grid-cols-[calc(240px---spacing(6))]",
          inAnimation() && "overflow-y-hidden",
          open()
            ? "max-xl:w-[240px] max-xl:p-3"
            : "max-md:w-4 max-md:ps-[calc(--spacing(1.5)-1px)] max-xl:w-6 max-xl:ps-[calc(--spacing(2.5)-1px)] max-xl:overflow-clip",
          props.container?.class,
        )}
        onFocusIn={(e) => {
          if (e.target instanceof Element && e.target.matches(":focus-visible"))
            setFocused(true);
        }}
        onFocusOut={(e) => {
          if (
            !(
              e.relatedTarget instanceof Node &&
              e.currentTarget.contains(e.relatedTarget)
            )
          )
            setFocused(false);
        }}
        onPointerDown={(e) => {
          if (
            !mobileOpen() &&
            (e.pointerType === "touch" || e.pointerType === "pen")
          ) {
            setMobileOpen(true);
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            if (exitTimer) window.clearTimeout(exitTimer);
            if (!hover()) setHover(true);
          }
        }}
        onPointerLeave={(e) => {
          if (hover() && e.pointerType === "mouse") {
            if (exitTimer) window.clearTimeout(exitTimer);
            exitTimer = window.setTimeout(
              () => {
                setHover(false);
              },
              // If the pointer leaves the window, use a longer timeout
              window.innerWidth - e.clientX < 30 ? 700 : 50,
            );
          }
        }}
      >
        <div class="flex flex-col xl:items-end xl:text-end">
          {header()}
          <h3
            id="nd-toc-title"
            class={cn(
              "inline-flex items-center gap-1.5 overflow-hidden text-xs text-fd-muted-foreground transition-[opacity,height] opacity-0 h-0",
              open()
                ? "opacity-100 h-6"
                : "xl:[@media(hover:none)]:opacity-100 xl:[@media(hover:none)]:h-6",
            )}
          >
            <Text class="size-3.5 shrink-0" />
            {t("On this page")}
          </h3>
          <TOCPanel />
          {footer()}
        </div>
      </TOCScrollArea>
    </Show>
  );
}
