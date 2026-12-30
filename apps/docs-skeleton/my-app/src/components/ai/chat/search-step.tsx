import type { JSX } from "@solidjs/web";

import { SearchIcon, ChevronRightIcon } from "@lucide/solid";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from "@ui-sdk/solid/collapsible";
import { Link } from "fumadocs-ui/framework";
import { createMemo, Show, For } from "solid-js";

import { cn } from "../../../lib/cn";
import { t } from "../../../lib/t";
import { Spinner } from "./parts";

interface SearchPart {
  state: string;
  input?: { query?: string };
  output?: { doc?: { url: string; title: string } | null }[];
}

function statusOf(part: SearchPart, live: boolean): string {
  if (part.state === "output-available") {
    return t("Searched");
  }
  return live ? t("Searching") : t("Search stopped");
}

/** A search the assistant ran, which opens to show the pages it found. */
function AIChatSearch(props: { part: SearchPart; live: boolean }): JSX.Element {
  const done = (): boolean => props.part.state === "output-available";
  const running = (): boolean =>
    props.live && !props.part.state.startsWith("output-");
  const links = createMemo(() => {
    const result: { url: string; title: string }[] = [];
    if (done()) {
      for (const { doc } of props.part.output ?? []) {
        if (doc) {
          result.push(doc);
        }
      }
    }
    return result;
  });

  return (
    <Collapsible
      disabled={links().length === 0}
      class="motion-safe:animate-fd-fade-in"
    >
      <CollapsibleTrigger class="group/trigger -ms-1 flex max-w-full items-center gap-2 rounded-md py-0.5 ps-1 pe-1.5 text-start text-sm text-fd-muted-foreground transition-colors not-data-disabled:hover:text-fd-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-fd-ring">
        <span class="flex w-4 shrink-0 justify-center [&_svg]:size-3.5">
          <Show when={running()} fallback={<SearchIcon />}>
            <Spinner />
          </Show>
        </span>
        <span class={cn("shrink-0", running() && "motion-safe:animate-pulse")}>
          <Show
            when={props.part.state === "output-error"}
            fallback={statusOf(props.part, props.live)}
          >
            <span class="text-fd-error">{t("Search failed")}</span>
          </Show>
        </span>
        <Show when={props.part.input?.query}>
          {(query) => (
            <span class="truncate text-fd-muted-foreground/75">
              “{query()}”
            </span>
          )}
        </Show>
        <Show when={done()}>
          <span class="shrink-0 text-xs text-fd-muted-foreground/75 tabular-nums">
            {links().length === 1
              ? t("1 result")
              : t("{count} results", {
                  variables: { count: String(links().length) },
                })}
          </span>
        </Show>
        <ChevronRightIcon class="size-3.5 shrink-0 opacity-50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-disabled/trigger:hidden group-data-open/trigger:rotate-90 rtl:rotate-180 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsiblePanel class="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none">
        <div class="ms-[7.5px] mt-1.5 flex flex-col gap-1 border-s ps-4 pb-1 text-xs text-fd-muted-foreground">
          <For each={links()}>
            {(doc) => (
              <Link
                href={doc.url}
                class="truncate transition-colors hover:text-fd-accent-foreground"
              >
                {doc.title}
              </Link>
            )}
          </For>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export { AIChatSearch };
