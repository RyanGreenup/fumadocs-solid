import type { Accessor } from "solid-js";

import { createMemo } from "solid-js";

import { useTabsGroups, useTreePath } from "@/contexts/tree";
import { usePathname } from "@/framework";

import type { LayoutTab } from ".";

import { isLayoutTabActive } from ".";

interface ActiveTabs {
  tabs: Accessor<LayoutTab[] | undefined>;
  /** The index of the active tab, or -1. */
  selected: Accessor<number>;
}

/** Finds the innermost group of tabs around the current page, and its active tab. */
export function useActiveTabs(options: Accessor<LayoutTab[]>): ActiveTabs {
  const pathname = usePathname();
  const tabs = createMemo(
    () =>
      useTabsGroups(options()).findLast(
        (group) => typeof group.active?.root !== "string",
      )?.options,
  );
  const selected = createMemo(() => {
    const path = useTreePath();
    return (
      tabs()?.findLastIndex((item) =>
        isLayoutTabActive(item, path, pathname()),
      ) ?? -1
    );
  });
  return { tabs, selected };
}
