import type { FlameFrame, FlameUnit } from "./types";

type Side = "left" | "right";

interface StackNode {
  name: string;
  left: number;
  right: number;
  children: Map<string, StackNode>;
}

/** Baseline stacks, optional comparison stacks and the unit of the values. */
interface FoldedStacksInput {
  /** One stack per line: frames joined by `;`, a space, then the value. */
  baseline: string;
  /** Stacks of the comparison side. Giving them makes a diff profile. */
  comparison?: string | undefined;
  unit?: FlameUnit | undefined;
}

const LINE = /^(?<stack>.*\S)\s+(?<value>\d+(?:\.\d+)?)$/u;
const PREVIEW_LENGTH = 60;

const newNode = (name: string): StackNode => ({
  children: new Map(),
  left: 0,
  name,
  right: 0,
});

const childOf = (node: StackNode, name: string): StackNode => {
  const existing = node.children.get(name);
  if (existing !== undefined) {
    return existing;
  }
  const child = newNode(name);
  node.children.set(name, child);
  return child;
};

const addLine = (root: StackNode, line: string, side: Side): void => {
  const groups = LINE.exec(line)?.groups;
  if (groups === undefined) {
    throw new Error(`Cannot parse line: ${line.slice(0, PREVIEW_LENGTH)}`);
  }
  const value = Number(groups["value"]);
  const frames = (groups["stack"] ?? "").split(";").filter(Boolean);
  let node = root;
  node[side] += value;
  for (const frame of frames) {
    node = childOf(node, frame);
    node[side] += value;
  }
};

// Adds the stacks of one side to the tree and returns how many there were
const addFolded = (root: StackNode, text: string, side: Side): number => {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
  for (const line of lines) {
    addLine(root, line, side);
  }
  return lines.length;
};

const sortedChildren = (node: Readonly<StackNode>): StackNode[] =>
  [...node.children.values()].toSorted((first, second) =>
    first.name.localeCompare(second.name, "en"),
  );

const sumOf = (nodes: readonly StackNode[], side: Side): number =>
  nodes.reduce((total, node) => total + node[side], 0);

// Depth-first walk that writes the nested-set columns
const toFrame = (
  root: StackNode,
  input: Readonly<FoldedStacksInput>,
): FlameFrame => {
  const frame: FlameFrame = {
    label: [],
    level: [],
    self: [],
    unit: input.unit,
    value: [],
  };
  const right = { self: [] as number[], value: [] as number[] };
  const stack: { level: number; node: StackNode }[] = [
    { level: 0, node: root },
  ];
  for (let entry = stack.pop(); entry; entry = stack.pop()) {
    const { level, node } = entry;
    const children = sortedChildren(node);
    frame.label.push(node.name);
    frame.level.push(level);
    frame.value.push(node.left);
    frame.self.push(node.left - sumOf(children, "left"));
    right.value.push(node.right);
    right.self.push(node.right - sumOf(children, "right"));
    for (const child of children.toReversed()) {
      stack.push({ level: level + 1, node: child });
    }
  }
  return { ...frame, selfRight: right.self, valueRight: right.value };
};

/**
 * Builds a profile from folded stacks, the text format of flame graph tools:
 * one stack per line, frames joined by `;`, then a space and the value, as
 * in `main;handle;db.query 42`. Blank lines and lines that start with `#`
 * are skipped. With comparison stacks the result is a diff profile, where
 * `value` holds the baseline. Throws when a line cannot be parsed or a side
 * has no stacks.
 */
function foldedToFrame(input: Readonly<FoldedStacksInput>): FlameFrame {
  const root = newNode("total");
  if (addFolded(root, input.baseline, "left") === 0) {
    throw new Error("No stacks found in the baseline.");
  }
  const comparison = input.comparison?.trim() ?? "";
  const isDiff = comparison !== "";
  if (isDiff && addFolded(root, comparison, "right") === 0) {
    throw new Error("No stacks found in the comparison.");
  }
  const frame = toFrame(root, input);
  if (isDiff) {
    return frame;
  }
  return {
    label: frame.label,
    level: frame.level,
    self: frame.self,
    unit: frame.unit,
    value: frame.value,
  };
}

export { foldedToFrame };
export type { FoldedStacksInput };
