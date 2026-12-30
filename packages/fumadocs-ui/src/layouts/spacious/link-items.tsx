import type { JSX } from "@solidjs/web";

import { ArrowUpRightIcon } from "@lucide/solid";
import { MenuItem } from "@ui-sdk/solid/menu";
import { For, Show } from "solid-js";

import type { IconItemType } from "@/layouts/shared";

import { Link } from "@/framework";

import { itemClass } from "./menu-styles";

/** The icon links of the layout, as items of the menu. */
function LinkItems(props: { items: IconItemType[] }): JSX.Element {
  return (
    <div class="flex flex-col p-1 lg:hidden">
      <For each={props.items}>
        {(item) => (
          <MenuItem
            render={(attrs) => (
              <Link {...attrs} href={item.url} external={item.external} />
            )}
            class={itemClass}
          >
            <span class="flex items-center justify-center size-4">
              {item.icon}
            </span>
            <span class="flex-1">{item.text}</span>
            <Show when={item.external}>
              <ArrowUpRightIcon class="text-fd-muted-foreground" />
            </Show>
          </MenuItem>
        )}
      </For>
    </div>
  );
}

export { LinkItems };
