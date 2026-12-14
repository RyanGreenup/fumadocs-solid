import type { Element, Parents, Root } from "hast";
import type { VFile } from "vfile";

import { CONTINUE, EXIT, visit } from "unist-util-visit";

type Transform = (tree: Root, file: VFile) => void;
interface Fence {
  parent: Parents;
  index: number;
  position: NonNullable<Element["position"]>;
}

// rehypeCode replaces each pre in place with a highlight fragment.
const fences = new WeakMap<VFile, Fence[]>();

/** Save each fence's slot before highlighting replaces it. */
export function captureFences(): Transform {
  return (tree, file) => {
    const slots: Fence[] = [];
    visit(tree, "element", (node, index, parent) => {
      if (
        node.tagName === "pre" &&
        node.position &&
        parent &&
        index !== undefined
      ) {
        slots.push({ parent, index, position: node.position });
      }
    });
    fences.set(file, slots);
  };
}

/** Stamp only positioned elements, including the restored highlighted fences. */
export function stampLines(): Transform {
  return (tree, file) => {
    for (const { parent, index, position } of fences.get(file) ?? []) {
      const fragment = parent.children[index];
      if (fragment) {
        visit(fragment, "element", (node) => {
          if (node.tagName !== "pre") {
            return CONTINUE;
          }
          node.position = position;
          return EXIT;
        });
      }
    }
    fences.delete(file);
    visit(tree, "element", (node) => {
      if (!node.position) {
        return;
      }
      node.properties["data-source-line"] = node.position.start.line;
      node.properties["data-source-line-end"] = node.position.end.line;
    });
  };
}
