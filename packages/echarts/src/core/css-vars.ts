import type { Accessor } from "solid-js";

import { createSignal, onCleanup } from "solid-js";

/**
 * Resolve CSS custom properties on document.documentElement to concrete
 *  values, reactively.
 *
 *  Canvas renderers (ECharts) cannot consume var() references, so the
 *  variables must be resolved via getComputedStyle. The returned accessor
 *  updates when:
 *  - the html element's class, data-color-scheme, data-theme or style attribute mutates (a
 *    design-system theme switch, or a .dark toggle), or
 *  - the prefers-color-scheme media query flips (system theme changes).
 *
 *  Both listeners are removed in onCleanup, so call this under a component
 *  or reactive root. No variable names are baked in: callers decide which
 *  custom properties matter.
 */
export function createResolvedCssVars(
  varNames: readonly string[],
): Accessor<Record<string, string>> {
  const resolve = (): Record<string, string> => {
    const style = getComputedStyle(document.documentElement);
    const out: Record<string, string> = {};
    for (const name of varNames) {
      out[name] = style.getPropertyValue(name).trim();
    }
    return out;
  };

  const [vars, setVars] = createSignal<Record<string, string>>(resolve());
  const refresh = (): void => {
    setVars(resolve());
  };

  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {
    attributeFilter: ["class", "data-color-scheme", "data-theme", "style"],
    attributes: true,
  });

  const media = globalThis.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", refresh);

  onCleanup(() => {
    observer.disconnect();
    media.removeEventListener("change", refresh);
  });

  return vars;
}
