import type { CollapsedConfig, LevelItem } from "./types";

import { COLLAPSE_THRESHOLD } from "./constants";

type ConfigMap = Map<LevelItem, CollapsedConfig>;

/**
 * The collapsible groups of a tree. Every item of a group maps to the group's
 * config. Updates return a new map, so a signal that holds one sees a change.
 */
class CollapsedMap {
  private readonly map: ConfigMap;

  public constructor(map: ConfigMap = new Map()) {
    this.map = map;
  }

  /** The group of an item, or undefined when it is in none. */
  public get(item: LevelItem): CollapsedConfig | undefined {
    return this.map.get(item);
  }

  /** The config of every grouped item. A group appears once per item. */
  public values(): CollapsedConfig[] {
    return [...this.map.values()];
  }

  /** The number of grouped items. */
  public size(): number {
    return this.map.size;
  }

  /** Collapses or expands the group that `item` is in. */
  public setCollapsedStatus(item: LevelItem, collapsed: boolean): CollapsedMap {
    const config = this.map.get(item);
    if (config === undefined) {
      return this;
    }
    const next: ConfigMap = new Map(this.map);
    const updated = { ...config, collapsed };
    for (const member of config.items) {
      next.set(member, updated);
    }
    return new CollapsedMap(next);
  }

  /** Collapses or expands every group. */
  public setAllCollapsedStatus(collapsed: boolean): CollapsedMap {
    const next: ConfigMap = new Map();
    for (const [item, config] of this.map) {
      next.set(item, { ...config, collapsed });
    }
    return new CollapsedMap(next);
  }
}

// A single child that holds nearly all of its parent's value merges with it
const addItem = (map: ConfigMap, item: LevelItem, parent: LevelItem): void => {
  const isMergeable =
    item.value > parent.value * COLLAPSE_THRESHOLD &&
    parent.children.length === 1;
  if (!isMergeable) {
    return;
  }
  const existing = map.get(parent);
  if (existing === undefined) {
    const config = { collapsed: true, items: [parent, item] };
    map.set(parent, config);
    map.set(item, config);
    return;
  }
  existing.items.push(item);
  map.set(item, existing);
};

/**
 * Finds the collapsible groups under `root`: chains of items where each has
 * one child that holds more than 99% of its value. Groups start collapsed.
 */
function buildCollapsedMap(root: LevelItem | undefined): CollapsedMap {
  const map: ConfigMap = new Map();
  const stack = root === undefined ? [] : [root];
  for (let current = stack.pop(); current; current = stack.pop()) {
    const [parent] = current.parents ?? [];
    if (parent !== undefined) {
      addItem(map, current, parent);
    }
    stack.push(...current.children.toReversed());
  }
  return new CollapsedMap(map);
}

export { buildCollapsedMap, CollapsedMap };
