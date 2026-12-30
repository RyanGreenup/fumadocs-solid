import type { ComponentProps, JSX } from "@solidjs/web";

import { Text } from "@lucide/solid";
import { createMemo, Show } from "solid-js";

import { useTOCItems, TOCScrollArea } from "@/components/toc";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

import { useGlassLayout } from "../..";
import { usePanel, TOCPanel } from "../toc-panel";

interface TOCProps {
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

/** The table of contents, a strip of lines that opens into a list of headings. */
function TOC(props: TOCProps): JSX.Element {
  const layout = useGlassLayout();
  const header = createMemo(() => props.header, { lazy: true });
  const footer = createMemo(() => props.footer, { lazy: true });
  const panel = usePanel();

  return (
    <Show
      when={useTOCItems().length > 0 || Boolean(header()) || Boolean(footer())}
    >
      <button
        type="button"
        aria-hidden="true"
        tabindex={-1}
        class={cn(
          "fixed inset-0 z-10 backdrop-blur-sm transition-opacity duration-300 [mask-image:radial-gradient(circle_at_center_right,white,white_200px,transparent_500px)] xl:hidden",
          !panel.open() && "opacity-0 pointer-events-none",
        )}
        onClick={() => {
          panel.close();
        }}
      />
      <TOCScrollArea
        id="nd-toc"
        {...props.container}
        style={definedStyle(props.container?.style)}
        class={cn(
          "z-10 grid transition-[width,padding] duration-300 [grid-area:right]",
          layout.props.aiChat?.open === true &&
            "panel" in layout.props.aiChat &&
            "invisible",
          "xl:sticky xl:top-10 xl:h-[calc(100dvh---spacing(10))] md:layout:[--fd-right-width:12px] xl:layout:[--fd-right-width:240px] xl:items-center xl:pe-4",
          "max-xl:fixed max-xl:top-1/2 max-xl:-translate-y-1/2 max-xl:end-1 max-xl:bg-fd-popover max-xl:text-fd-popover-foreground max-xl:border max-xl:rounded-xl max-xl:shadow-md max-xl:mask-none max-xl:max-h-[calc(100dvh---spacing(32))] max-xl:grid-cols-[calc(240px---spacing(6))]",
          panel.inAnimation() && "overflow-y-hidden",
          panel.open()
            ? "max-xl:w-[240px] max-xl:p-3"
            : "max-md:w-4 max-md:ps-[calc(--spacing(1.5)-1px)] max-xl:w-6 max-xl:ps-[calc(--spacing(2.5)-1px)] max-xl:overflow-clip",
          props.container?.class,
        )}
        {...panel.handlers}
      >
        <nav
          aria-labelledby="nd-toc-title"
          class="flex flex-col xl:items-end xl:text-end"
        >
          {header()}
          <h3
            id="nd-toc-title"
            class={cn(
              "inline-flex items-center gap-1.5 overflow-hidden text-xs text-fd-muted-foreground transition-[opacity,height] opacity-0 h-0",
              panel.open()
                ? "opacity-100 h-6"
                : "xl:[@media(hover:none)]:opacity-100 xl:[@media(hover:none)]:h-6",
            )}
          >
            <Text class="size-3.5 shrink-0" />
            {t("On this page")}
          </h3>
          <TOCPanel panel={panel} />
          {footer()}
        </nav>
      </TOCScrollArea>
    </Show>
  );
}

export type { TOCProps };
export { TOC };
export { TOCProvider, type TOCProviderProps } from "@/components/toc";
