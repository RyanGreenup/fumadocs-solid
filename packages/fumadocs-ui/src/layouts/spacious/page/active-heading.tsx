import type { JSX } from "@solidjs/web";

import { createMemo, Show } from "solid-js";

import { useTOCSelector, useTOCItems } from "@/components/toc";
import { cn } from "@/utils/cn";
import { solidNode } from "@/utils/solid-node";

/** The active heading, which rolls in from the direction of the scroll. */
function ActiveHeading(props: {
  fallback: JSX.Element;
  class?: string;
  activeClassName?: string;
}): JSX.Element {
  const active = createMemo(() =>
    useTOCSelector((items) => items.find((item) => item.active)?.original),
  );
  const shown = createMemo<{ item: ReturnType<typeof active>; roll: number }>(
    (previous) => {
      const item = active();
      const items = useTOCItems();
      const position = (entry: typeof item): number =>
        entry ? items.indexOf(entry) : -1;
      const roll =
        !previous || position(item) >= position(previous.item) ? 1 : -1;
      return { item, roll };
    },
  );

  return (
    <span
      class={cn(
        "flex min-w-0 overflow-hidden",
        active() && props.activeClassName,
        props.class,
      )}
    >
      <Show when={shown()} keyed>
        {(entry) => (
          <span
            class="truncate motion-safe:animate-fd-roll-in"
            style={{ "--fd-roll": entry.roll }}
          >
            {entry.item ? solidNode(entry.item.title) : props.fallback}
          </span>
        )}
      </Show>
    </span>
  );
}

export { ActiveHeading };
