import type { Element, ElementContent, Root, RootContent } from "hast";

import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { VFile } from "vfile";

const parser = unified().use(remarkParse).use(remarkGfm);
const toHast = remarkRehype();

/** Parses Markdown into an HTML tree. */
export function parseMarkdown(text: string): Root {
  const file = new VFile(text);
  return toHast(parser.parse(file), file);
}

/**
 * Fades in the words after the first `previous`, and returns how many there are.
 *
 * Rebuilding a live block must not restart animations on earlier words.
 */
export function animateWords(tree: Root, previous: number): number {
  let count = 0;

  const animate = (text: string): ElementContent[] => {
    const words = text.split(/(?=\s)/u);
    const skip = Math.max(0, previous - count);
    count += words.length;
    const seen = words.slice(0, skip).join("");
    const fresh = words.slice(skip).map((word): Element => ({
      type: "element",
      tagName: "span",
      properties: { className: ["motion-safe:animate-fd-fade-in"] },
      children: [{ type: "text", value: word }],
    }));
    return seen === "" ? fresh : [{ type: "text", value: seen }, ...fresh];
  };

  const animateAll = <Node extends RootContent>(
    nodes: Node[],
  ): (Node | ElementContent)[] =>
    nodes.flatMap((node): (Node | ElementContent)[] => {
      if (node.type === "text" && node.value !== "") {
        return animate(node.value);
      }
      if (node.type === "element" && node.tagName !== "pre") {
        node.children = animateAll(node.children);
      }
      return [node];
    });

  tree.children = animateAll(tree.children);
  return count;
}
