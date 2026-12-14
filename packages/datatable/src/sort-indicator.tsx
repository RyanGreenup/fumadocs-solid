import type { JSX } from "@solidjs/web";

import ChevronDownIcon from "@lucide/solid/icons/chevron-down";
import ChevronUpIcon from "@lucide/solid/icons/chevron-up";
import { Match, Switch } from "solid-js";

import type { SortDirection } from "./attrs";

/** The chevron of a sorted column header. An unsorted column shows none. */
function SortIndicator(props: { sorted: SortDirection }): JSX.Element {
  return (
    <Switch>
      <Match when={props.sorted === "asc"}>
        <ChevronUpIcon aria-hidden="true" class="size-4 shrink-0" />
      </Match>
      <Match when={props.sorted === "desc"}>
        <ChevronDownIcon aria-hidden="true" class="size-4 shrink-0" />
      </Match>
    </Switch>
  );
}

export { SortIndicator };
