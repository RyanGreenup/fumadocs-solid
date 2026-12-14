import type { FlameFrame, FrameReader, LevelItem } from "./types";

/** The levels of a tree, and its items grouped by label. */
interface NestedSetLevels {
  levels: LevelItem[][];
  byLabel: Map<string, LevelItem[]>;
}

const REQUIRED_COLUMNS = ["label", "level", "value", "self"] as const;

/**
 * Checks that a frame has its columns. Throws an error that names what is
 * wrong, since the frame can come from text a user pasted.
 */
function checkFrame(frame: Readonly<FlameFrame>): void {
  const missing = REQUIRED_COLUMNS.filter((key) => !Array.isArray(frame[key]));
  if (missing.length > 0) {
    throw new Error(`Data is missing fields: ${missing.join(", ")}`);
  }
  if ((frame.valueRight === undefined) !== (frame.selfRight === undefined)) {
    throw new Error(
      "Malformed frame: valueRight and selfRight have to be present together.",
    );
  }
}

const rowValue = (reader: Readonly<FrameReader>, index: number): number =>
  reader.getValue(index) + reader.getValueRight(index);

const appendTo = <Item>(
  groups: Map<string, Item[]>,
  key: string,
  item: Item,
): void => {
  const group = groups.get(key);
  if (group === undefined) {
    groups.set(key, [item]);
    return;
  }
  group.push(item);
};

// A row at the same level as the one before it, or above it, is a sibling of
// the last item on its level: it starts where that sibling ends
const siblingStart = (
  reader: Readonly<FrameReader>,
  sibling: Readonly<LevelItem>,
): number => sibling.start + rowValue(reader, sibling.itemIndexes[0] ?? 0);

/**
 * Converts the nested-set rows of a profile into levels of linked items, and
 * computes where each item starts.
 */
function nestedSetToLevels(reader: Readonly<FrameReader>): NestedSetLevels {
  const levels: LevelItem[][] = [];
  const byLabel = new Map<string, LevelItem[]>();
  // Where the next item starts, and what it hangs under
  const cursor: { offset: number; parent: LevelItem | undefined } = {
    offset: 0,
    parent: undefined,
  };
  let previousLevel = -1;

  for (let index = 0; index < reader.length; index += 1) {
    const level = reader.getLevel(index);
    const row = levels[level] ?? [];
    levels[level] = row;
    const sibling = previousLevel >= level ? row.at(-1) : undefined;
    if (sibling !== undefined) {
      cursor.offset = siblingStart(reader, sibling);
      cursor.parent = sibling.parents?.[0];
    }
    const item: LevelItem = {
      children: [],
      itemIndexes: [index],
      level,
      parents: cursor.parent === undefined ? undefined : [cursor.parent],
      start: cursor.offset,
      value: rowValue(reader, index),
      valueRight: reader.isDiffFlamegraph()
        ? reader.getValueRight(index)
        : undefined,
    };
    appendTo(byLabel, reader.getLabel(index), item);
    cursor.parent?.children.push(item);
    cursor.parent = item;
    row.push(item);
    previousLevel = level;
  }
  return { byLabel, levels };
}

export { appendTo, checkFrame, nestedSetToLevels };
export type { NestedSetLevels };
