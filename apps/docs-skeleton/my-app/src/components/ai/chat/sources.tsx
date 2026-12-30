import type { JSX } from "@solidjs/web";

import { Link } from "fumadocs-ui/framework";
import { Show, For } from "solid-js";

import { t } from "../../../lib/t";
import { stagger } from "./parts";

/** Numbered links to the pages an answer came from. */
function AIChatSources(props: {
  sources: { url: string; title?: string | null; label?: string | null }[];
}): JSX.Element {
  return (
    <Show when={props.sources.length > 0}>
      <ol
        aria-label={t("Sources", { note: "aria-label" })}
        class="flex flex-wrap gap-1.5"
      >
        <For each={props.sources}>
          {(source, index) => (
            <li class="motion-safe:animate-fd-roll-in" style={stagger()}>
              <Link
                href={source.url}
                class="flex h-7 max-w-56 items-center gap-1.5 rounded-lg border bg-fd-card ps-1.5 pe-2 text-xs text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
              >
                <span class="flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-md bg-fd-secondary px-1 font-mono text-[10.5px] tabular-nums">
                  {source.label ?? index() + 1}
                </span>
                <span class="truncate">{source.title ?? source.url}</span>
              </Link>
            </li>
          )}
        </For>
      </ol>
    </Show>
  );
}

export { AIChatSources };
