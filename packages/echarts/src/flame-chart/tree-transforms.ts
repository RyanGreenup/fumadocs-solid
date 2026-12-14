import type { FlameDirection, FrameReader, LevelItem } from "./types";

import { appendTo } from "./nested-set";

interface MergeStep {
  previous: LevelItem | undefined;
  items: LevelItem[];
  level: number;
}

interface ParentStep {
  child: LevelItem;
  parent: LevelItem;
}

const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

const opposite = (direction: FlameDirection): FlameDirection =>
  direction === "parents" ? "children" : "parents";

const following = (
  item: Readonly<LevelItem>,
  direction: FlameDirection,
): LevelItem[] => item[direction] ?? [];

// Copies the chain of callers above one item. Every caller is resized to the
// item's value, so it is credited only with what it passed down to the item
const copyParentChain = (root: Readonly<LevelItem>): LevelItem => {
  const copy: LevelItem = { ...root, children: [] };
  const [firstParent] = root.parents ?? [];
  const queue: ParentStep[] =
    firstParent === undefined ? [] : [{ child: copy, parent: firstParent }];
  for (let step = queue.shift(); step; step = queue.shift()) {
    const node: LevelItem = {
      ...step.parent,
      children: [step.child],
      parents: [],
      value: step.child.value,
      valueRight: step.child.valueRight,
    };
    step.child.parents = [node];
    const [grandparent] = step.parent.parents ?? [];
    if (grandparent !== undefined) {
      queue.push({ child: node, parent: grandparent });
    }
  }
  return copy;
};

const mergedItem = (step: Readonly<MergeStep>): LevelItem => {
  const isDiff = step.items.some((item) => item.valueRight !== undefined);
  return {
    children: [],
    itemIndexes: step.items.flatMap((item) => item.itemIndexes),
    level: step.level,
    parents: [],
    start: 0,
    value: sum(step.items.map((item) => item.value)),
    valueRight: isDiff
      ? sum(step.items.map((item) => item.valueRight ?? 0))
      : undefined,
  };
};

// Links a merged item under the one it came from, to the right of the
// siblings that are already there
const attach = (
  item: LevelItem,
  previous: LevelItem,
  direction: FlameDirection,
): void => {
  const siblings = following(previous, direction);
  item[opposite(direction)] = [previous];
  item.start = previous.start + sum(siblings.map((node) => node.value));
  siblings.push(item);
  previous[direction] = siblings;
};

const groupByLabel = (
  items: readonly LevelItem[],
  reader: Readonly<FrameReader>,
): LevelItem[][] => {
  const groups = new Map<string, LevelItem[]>();
  for (const item of items) {
    appendTo(groups, reader.getLabel(item.itemIndexes[0] ?? 0), item);
  }
  return [...groups.values()];
};

// Toward the callers the walk starts at the symbol and ends at the root.
// Reverse the levels so the root is drawn on top
const rootLast = (levels: LevelItem[][]): LevelItem[][] => {
  const reversed = levels.toReversed();
  for (const [index, level] of reversed.entries()) {
    for (const item of level) {
      item.level = index;
    }
  }
  return reversed;
};

/**
 * Merges trees that stand for the same work: walking in `direction`, items
 * with the same label become one. Returns the levels of the merged tree.
 * Toward the callers the levels are reversed, so the root is the last level.
 */
function mergeSubtrees(
  roots: LevelItem[],
  reader: Readonly<FrameReader>,
  direction: FlameDirection = "children",
): LevelItem[][] {
  const levels: LevelItem[][] = [];
  const queue: MergeStep[] = [{ items: roots, level: 0, previous: undefined }];
  for (let step = queue.shift(); step; step = queue.shift()) {
    const item = mergedItem(step);
    const row = levels[step.level] ?? [];
    row.push(item);
    levels[step.level] = row;
    if (step.previous !== undefined) {
      attach(item, step.previous, direction);
    }
    const nodes = step.items.flatMap((node) => following(node, direction));
    for (const items of groupByLabel(nodes, reader)) {
      queue.push({ items, level: step.level + 1, previous: item });
    }
  }
  return direction === "parents" ? rootLast(levels) : levels;
}

/** Merges the callers of every item in `roots` into one tree of levels. */
function mergeParentSubtrees(
  roots: readonly LevelItem[],
  reader: Readonly<FrameReader>,
): LevelItem[][] {
  const chains = roots.map((root) => copyParentChain(root));
  return mergeSubtrees(chains, reader, "parents");
}

export { mergeParentSubtrees, mergeSubtrees };
