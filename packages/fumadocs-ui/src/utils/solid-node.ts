import type { JSX } from "@solidjs/web";
import type { Node } from "fumadocs-core/page-tree";

/**
 * Converts a page tree or table of contents value to a Solid child.
 *
 * Fumadocs types these values for React, whose only extra renderable value is `bigint`.
 *
 * @param node - The name, title, icon or description to render.
 * @returns The same value, with a `bigint` written as text.
 */
export function solidNode(node: Node["name"]): JSX.Element {
  return typeof node === "bigint" ? String(node) : node;
}
