import type { ElkNode } from "elkjs/lib/elk-api";

/*
 * The ELK layout engine, loaded on first use: it is large, and a page
 * without a diagram should not pay for it.
 */

/** Lays out a graph and returns it with positions filled in. */
type LayoutEngine = (graph: ElkNode) => Promise<ElkNode>;

const state: { engine?: Promise<LayoutEngine> } = {};

const loadEngine = async (): Promise<LayoutEngine> => {
  const { default: Elk } = await import("elkjs/lib/elk.bundled.js");
  const elk = new Elk();
  return (graph) => elk.layout(graph);
};

/** How many results to keep. A page seldom has more diagrams than this. */
const CACHE_SIZE = 24;
const cache = new Map<string, Promise<ElkNode>>();

/**
 * Lays out a graph with ELK, or returns the answer it gave before
 *
 * The same graph, with the same sizes, lays out the same way, so results
 * are kept: an editor that redraws a diagram each time the cursor leaves it
 * gets its positions at once.
 */
const layoutWithElk: LayoutEngine = async (graph) => {
  const key = JSON.stringify(graph);
  const known = cache.get(key);
  if (known !== undefined) {
    return structuredClone(await known);
  }
  state.engine ??= loadEngine();
  const engine = await state.engine;
  // ELK writes positions into the graph it is given, so it gets a copy.
  const result = engine(structuredClone(graph));
  cache.set(key, result);
  if (cache.size > CACHE_SIZE) {
    const [oldest] = cache.keys();
    if (oldest !== undefined) {
      cache.delete(oldest);
    }
  }
  try {
    return structuredClone(await result);
  } catch (error) {
    cache.delete(key);
    throw error;
  }
};

export { layoutWithElk };
export type { LayoutEngine };
