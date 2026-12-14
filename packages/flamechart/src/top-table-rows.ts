import type { FlameGraphDataContainer } from "@ryangreenup/echarts";

/** One symbol of the top table, with its values summed over the profile. */
interface TopTableRow {
  label: string;
  /** Value of the symbol alone, summed over every place it appears. */
  self: number;
  /** Value of the symbol and its callees. The baseline side in a diff. */
  total: number;
  /** Comparison side of `total`. Zero unless the profile is a diff. */
  totalRight: number;
  /** `self` as a percent of the whole profile. */
  selfPercent: number;
  /** `total` as a percent of the whole profile, or of the baseline. */
  totalPercent: number;
  /** `totalRight` as a percent of the comparison side. */
  comparisonPercent: number;
  /**
   * Change of the symbol's share from baseline to comparison, in percent.
   * -100 for a symbol that is gone, Infinity for one that is new.
   */
  diff: number;
}

interface Sums {
  self: number;
  total: number;
  totalRight: number;
}

const PERCENT = 100;

// Sums every row by symbol. A recursive call is inside its own caller, so
// adding its total again would count it twice
const sumByLabel = (
  data: FlameGraphDataContainer,
  matchedLabels: ReadonlySet<string> | undefined,
): Map<string, Sums> => {
  const table = new Map<string, Sums>();
  const callStack: string[] = [];
  for (let index = 0; index < data.length; index += 1) {
    const label = data.getLabel(index);
    callStack.length = Math.min(callStack.length, data.getLevel(index));
    if (matchedLabels?.has(label) ?? true) {
      const sums = table.get(label) ?? { self: 0, total: 0, totalRight: 0 };
      const isRecursive = callStack.includes(label);
      sums.self += data.getSelf(index);
      sums.total += isRecursive ? 0 : data.getValue(index);
      sums.totalRight += isRecursive ? 0 : data.getValueRight(index);
      table.set(label, sums);
    }
    callStack.push(label);
  }
  return table;
};

const share = (value: number, total: number): number =>
  total > 0 ? (value / total) * PERCENT : 0;

/**
 * The change from a baseline share to a comparison share, in percent.
 * Infinite for a share that is new, and 0 when both are 0.
 */
function diffOf(baseline: number, comparison: number): number {
  if (baseline > 0) {
    return ((comparison - baseline) / baseline) * PERCENT;
  }
  return comparison > 0 ? Number.POSITIVE_INFINITY : 0;
}

/**
 * Builds the rows of the top table: one per symbol, or one per symbol that
 * matches the search when there is one.
 */
function buildTopTableRows(
  data: FlameGraphDataContainer,
  matchedLabels: ReadonlySet<string> | undefined,
): TopTableRow[] {
  const root = data.getRoot();
  const totalRight = root?.valueRight ?? 0;
  const totalLeft = (root?.value ?? 0) - totalRight;
  return [...sumByLabel(data, matchedLabels)].map(([label, sums]) => {
    const totalPercent = share(sums.total, totalLeft);
    const comparisonPercent = share(sums.totalRight, totalRight);
    return {
      comparisonPercent,
      diff: diffOf(totalPercent, comparisonPercent),
      label,
      self: sums.self,
      selfPercent: share(sums.self, totalLeft),
      total: sums.total,
      totalPercent,
      totalRight: sums.totalRight,
    };
  });
}

/** The text of a diff: a signed percent, or `new` or `removed`. */
function formatDiff(diff: number): string {
  if (diff === Number.POSITIVE_INFINITY) {
    return "new";
  }
  if (diff <= -PERCENT) {
    return "removed";
  }
  return `${diff > 0 ? "+" : ""}${diff.toFixed(1)}%`;
}

export { buildTopTableRows, diffOf, formatDiff };
export type { TopTableRow };
