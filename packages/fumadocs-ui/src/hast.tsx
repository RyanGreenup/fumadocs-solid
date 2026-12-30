import type { JSX } from "@solidjs/web";
import type { Element, Nodes, Root } from "hast";
import type { Component } from "solid-js";

import { dynamic } from "@solidjs/web";
import { find, html, svg } from "property-information";
import { createComponent } from "solid-js";

type Tag = keyof JSX.IntrinsicElements;

type Components = {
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

type Schema = typeof html;
type Overrides = Partial<Components>;
type Attributes = Record<string, unknown>;

/** Whether a property would run code or replace the element's children. */
function isUnsafe(name: string): boolean {
  return (
    ["children", "ref", "innerHTML"].includes(name) ||
    name.startsWith("prop:") ||
    /^on/iu.test(name)
  );
}

function attributesOf(node: Element, schema: Schema): Attributes {
  const attributes: Attributes = {};
  for (const [name, value] of Object.entries(node.properties)) {
    if (
      value !== undefined &&
      value !== null &&
      !Number.isNaN(value) &&
      !isUnsafe(name)
    ) {
      const info = find(schema, name);
      const separator = info.commaSeparated ? ", " : " ";
      attributes[info.attribute] = Array.isArray(value)
        ? value.join(separator)
        : value;
    }
  }
  return attributes;
}

/** Moves the obsolete `align` attribute of a table cell to its style. */
function alignCell({ align, style, ...rest }: Attributes): Attributes {
  if (typeof align !== "string") {
    return style === undefined ? rest : { ...rest, style };
  }
  const alignment = `text-align:${align}`;
  return {
    ...rest,
    style: typeof style === "string" ? `${style};${alignment}` : alignment,
  };
}

/** Renders a hast tree with Solid, replacing elements with `components`. */
function toJsx(
  tree: Nodes,
  { components = {} }: { components?: Overrides } = {},
): JSX.Element {
  const overrides = new Map(Object.entries(components));

  function children(parent: Root | Element, schema: Schema): JSX.Element {
    const isTable =
      parent.type === "element" &&
      Object.hasOwn(tableContainers, parent.tagName);
    if (!isTable && parent.children.length === 1) {
      return render(parent.children[0], schema);
    }
    return parent.children
      .filter(
        (child) =>
          !(isTable && child.type === "text" && child.value.trim() === ""),
      )
      .map((child) => render(child, schema))
      .filter((item) => item !== undefined);
  }

  function element(node: Element, parentSchema: Schema): JSX.Element {
    const tag = node.tagName;
    const schema = tag === "svg" ? svg : parentSchema;
    const attributes = attributesOf(node, schema);
    const props =
      tag === "td" || tag === "th" ? alignCell(attributes) : attributes;
    const override = overrides.get(tag);
    if (typeof override === "function") {
      // Overrides may inspect the tree without forwarding it in DOM spreads.
      Object.defineProperty(props, "node", { value: node });
    }
    if (node.children.length > 0) {
      Object.defineProperty(props, "children", {
        enumerable: true,
        get: () => children(node, tag === "foreignObject" ? html : schema),
      });
    }
    return createComponent(
      dynamic(() => override ?? tag, { static: true }),
      props,
    );
  }

  function render(node: Nodes, schema: Schema): JSX.Element {
    if (node.type === "text") {
      return node.value;
    }
    if (node.type === "root") {
      return children(node, schema);
    }
    return node.type === "element" ? element(node, schema) : undefined;
  }

  return render(tree, html);
}

export type { Components };
export { toJsx };
