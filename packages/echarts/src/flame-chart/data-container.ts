import type { NestedSetLevels } from "./nested-set";
import type {
  DisplayValue,
  FlameFrame,
  FlameUnit,
  FrameReader,
  LevelItem,
} from "./types";

import { buildCollapsedMap, CollapsedMap } from "./collapsed-map";
import { formatValue, unitTitle } from "./format-value";
import { checkFrame, nestedSetToLevels } from "./nested-set";
import { mergeParentSubtrees, mergeSubtrees } from "./tree-transforms";

type NumericColumn = "self" | "selfRight" | "value" | "valueRight";
type RowIndex = number | readonly number[];

/** The callers and callees of one symbol, each as levels of merged items. */
interface SandwichLevels {
  callers: LevelItem[][];
  callees: LevelItem[][];
}

/**
 * Read access to a profile, and the trees built from it. The trees are built
 * on first use and kept.
 */
class FlameGraphDataContainer implements FrameReader {
  public readonly length: number;
  public readonly unit: FlameUnit;
  private readonly frame: FlameFrame;
  private readonly uniqueLabels: string[];
  private tree: NestedSetLevels | undefined = undefined;

  /**
   * Wraps a frame. Throws when the frame is missing a column, or has only
   * one of the two comparison columns.
   */
  public constructor(frame: FlameFrame) {
    checkFrame(frame);
    this.frame = frame;
    this.unit = frame.unit ?? "short";
    this.length = frame.label.length;
    this.uniqueLabels = [...new Set(frame.label)];
  }

  /** Whether the profile compares two sides. */
  public isDiffFlamegraph(): boolean {
    return (
      this.frame.valueRight !== undefined && this.frame.selfRight !== undefined
    );
  }

  /** The symbol of a row. */
  public getLabel(index: number): string {
    return this.frame.label[index] ?? "";
  }

  /** The depth of a row. */
  public getLevel(index: number): number {
    return this.frame.level[index] ?? 0;
  }

  /** Total value of a row, or the sum over the rows of a merged item. */
  public getValue(index: RowIndex): number {
    return this.column("value", index);
  }

  /** Comparison value of a row or rows. Zero unless the profile is a diff. */
  public getValueRight(index: RowIndex): number {
    return this.column("valueRight", index);
  }

  /** Self value of a row or rows. */
  public getSelf(index: RowIndex): number {
    return this.column("self", index);
  }

  /** Comparison self value of a row or rows. */
  public getSelfRight(index: RowIndex): number {
    return this.column("selfRight", index);
  }

  /** Formats a value in the unit of the profile. */
  public display(value: number): DisplayValue {
    return formatValue(value, this.unit);
  }

  /** The name of what the profile measures. */
  public getUnitTitle(): string {
    return unitTitle(this.unit);
  }

  /** Every distinct symbol, in order of first appearance. */
  public getUniqueLabels(): readonly string[] {
    return this.uniqueLabels;
  }

  /** The levels of the whole profile. The first level holds the root. */
  public getLevels(): LevelItem[][] {
    return this.getTree().levels;
  }

  /** The root of the whole profile. Undefined when the profile is empty. */
  public getRoot(): LevelItem | undefined {
    return this.getLevels()[0]?.[0];
  }

  /** Every item with the given symbol. */
  public getNodesWithLabel(label: string): LevelItem[] {
    return this.getTree().byLabel.get(label) ?? [];
  }

  /** The merged callers and callees of a symbol. */
  public getSandwichLevels(label: string): SandwichLevels {
    // A recursive call is already inside its outer call, so only the
    // outermost call of each stack is merged
    const nodes = this.getNodesWithLabel(label).filter(
      (node) => !this.hasAncestorWithLabel(node, label),
    );
    if (nodes.length === 0) {
      return { callees: [], callers: [] };
    }
    return {
      callees: mergeSubtrees(nodes, this),
      callers: mergeParentSubtrees(nodes, this),
    };
  }

  private hasAncestorWithLabel(
    node: Readonly<LevelItem>,
    label: string,
  ): boolean {
    for (
      let parent = node.parents?.[0];
      parent !== undefined;
      parent = parent.parents?.[0]
    ) {
      if (parent.itemIndexes.some((index) => this.getLabel(index) === label)) {
        return true;
      }
    }
    return false;
  }

  /** The collapsible groups of the profile, or none when `collapsing` is off. */
  public buildCollapsedMap(collapsing: boolean): CollapsedMap {
    return collapsing ? buildCollapsedMap(this.getRoot()) : new CollapsedMap();
  }

  private getTree(): NestedSetLevels {
    this.tree ??= nestedSetToLevels(this);
    return this.tree;
  }

  private column(name: NumericColumn, index: RowIndex): number {
    const values = this.frame[name];
    if (values === undefined) {
      return 0;
    }
    if (typeof index === "number") {
      return values[index] ?? 0;
    }
    return index.reduce((total, row) => total + (values[row] ?? 0), 0);
  }
}

export { FlameGraphDataContainer };
export type { SandwichLevels };
