import type { JSX } from "@solidjs/web";

import { createEffect, createUniqueId } from "solid-js";

import { cn } from "../lib/cn";

interface MermaidProps {
  /** The diagram in Mermaid syntax. */
  chart: string;
  class?: string;
}

// Mermaid takes colours as values, not CSS variables, so the theme is read from the page's tokens.
function themeVariables(style: CSSStyleDeclaration): Record<string, string> {
  const token = (name: string): string =>
    style.getPropertyValue(`--color-fd-${name}`).trim();
  return {
    background: token("card"),
    clusterBkg: token("card"),
    clusterBorder: token("border"),
    edgeLabelBackground: token("card"),
    fontFamily: style.fontFamily,
    fontSize: "14px",
    lineColor: token("muted-foreground"),
    mainBkg: token("background"),
    nodeBorder: token("border"),
    primaryColor: token("background"),
    primaryBorderColor: token("border"),
    primaryTextColor: token("foreground"),
    secondaryColor: token("muted"),
    tertiaryColor: token("card"),
    textColor: token("foreground"),
    titleColor: token("muted-foreground"),
  };
}

/**
 * A Mermaid diagram. The server renders the source as text; the browser
 * draws it after hydration and again when the chart or the colour scheme changes.
 */
function Mermaid(props: MermaidProps): JSX.Element {
  let host!: HTMLDivElement;
  const id = `mermaid-${createUniqueId()}`;

  let draws = 0;

  createEffect(
    () => props.chart,
    (chart) => {
      let cancelled = false;
      const draw = async (): Promise<void> => {
        draws += 1;
        const current = draws;
        // Mermaid is large, so pages without a chart never load it.
        const { default: mermaid } = await import("mermaid");
        if (cancelled || current !== draws) {
          return;
        }
        mermaid.initialize({
          startOnLoad: false,
          look: "classic",
          securityLevel: "strict",
          theme: "base",
          themeVariables: themeVariables(getComputedStyle(host)),
        });
        const { svg } = await mermaid.render(`${id}-${current}`, chart);
        if (cancelled || current !== draws) {
          return;
        }
        host.innerHTML = svg;
        // Mermaid centres a group's title where arrows enter the group, so move it to the corner.
        for (const cluster of host.querySelectorAll(".cluster")) {
          const box = cluster.querySelector("rect");
          const x = Number(box?.getAttribute("x")) + 12;
          const y = Number(box?.getAttribute("y")) + 6;
          cluster
            .querySelector(".cluster-label")
            ?.setAttribute("transform", `translate(${x}, ${y})`);
        }
      };
      const redraw = (): void => {
        draw().catch(reportError);
      };
      redraw();
      // The colours are baked into the drawing, so follow the colour scheme.
      const media = matchMedia("(prefers-color-scheme: dark)");
      const observer = new MutationObserver(redraw);
      observer.observe(document.documentElement, {
        attributeFilter: ["class", "data-color-scheme"],
        attributes: true,
      });
      media.addEventListener("change", redraw);
      return () => {
        cancelled = true;
        observer.disconnect();
        media.removeEventListener("change", redraw);
      };
    },
  );

  return (
    <div
      ref={host}
      class={cn(
        "fd-mermaid not-prose my-6 flex justify-center overflow-x-auto",
        props.class,
      )}
    >
      <pre class="text-sm text-fd-muted-foreground">{props.chart}</pre>
    </div>
  );
}

export const mermaidComponents = { Mermaid };
