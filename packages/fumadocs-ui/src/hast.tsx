import type { Element, Nodes, Root } from "hast";
import type { Component } from "solid-js";

import { dynamic, type JSX } from "@solidjs/web";
import { find, html, svg } from "property-information";

type Tag = keyof JSX.IntrinsicElements;

export type Components = {
  [K in Tag]: Component<JSX.IntrinsicElements[K] & { node?: Element }> | Tag;
} & {
  custom: Component<
    Record<string, unknown> & { tagName: string; children?: JSX.Element }
  >;
};

const tableContainers = {
  table: true,
  thead: true,
  tbody: true,
  tfoot: true,
  tr: true,
};

export function toJsx(
  tree: Nodes,
  { components }: { components?: Partial<Components> } = {},
): JSX.Element {
  function children(parent: Root | Element, schema: typeof html): JSX.Element {
    const table =
      parent.type === "element" &&
      Object.hasOwn(tableContainers, parent.tagName);
    if (!table && parent.children.length === 1)
      return render(parent.children[0], schema);

    const result: JSX.Element[] = [];
    for (const child of parent.children) {
      if (table && child.type === "text" && !child.value.trim()) continue;
      const item = render(child, schema);
      if (item !== undefined) result.push(item);
    }
    return result;
  }

  function render(node: Nodes, schema: typeof html): JSX.Element {
    if (node.type === "text") return node.value;
    if (node.type === "root") return children(node, schema);
    if (node.type !== "element") return;

    const tag = node.tagName;
    if (tag === "svg") schema = svg;
    const props: Record<string, unknown> = Object.create(null);
    for (const name in node.properties) {
      const value = node.properties[name];
      if (
        !Object.hasOwn(node.properties, name) ||
        value == null ||
        Number.isNaN(value)
      )
        continue;
      if (
        name === "children" ||
        name === "ref" ||
        name === "innerHTML" ||
        name.startsWith("prop:") ||
        /^on/i.test(name)
      )
        continue;
      const info = find(schema, name);
      props[info.attribute] = Array.isArray(value)
        ? value.join(info.commaSeparated ? ", " : " ")
        : value;
    }

    if ((tag === "td" || tag === "th") && typeof props.align === "string") {
      props.style =
        typeof props.style === "string"
          ? `${props.style};text-align:${props.align}`
          : {
              ...(props.style as JSX.CSSProperties),
              "text-align": props.align,
            };
      delete props.align;
    }

    const override =
      components && Object.hasOwn(components, tag)
        ? components[tag as keyof Components]
        : undefined;
    if (typeof override === "function") {
      // Overrides may inspect the tree without forwarding it in DOM spreads.
      Object.defineProperty(props, "node", { value: node });
    }
    if (node.children.length) {
      Object.defineProperty(props, "children", {
        enumerable: true,
        get: () => children(node, tag === "foreignObject" ? html : schema),
      });
    }

    const Element = dynamic(() => override ?? tag, { static: true });
    return Element(props);
  }

  return render(tree, html);
}
