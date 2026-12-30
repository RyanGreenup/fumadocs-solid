import type { Component } from "solid-js";

import { ssr } from "@solidjs/web";
import { untrack } from "solid-js";

import type { Body, Descriptor, DescriptorType, DiagramItem } from "./model";

import { buildModel } from "./model";
import { KINDS } from "./vocabulary";

/*
 * The diagram language as Solid 2 components, for rendering on a server.
 *
 * Every element inside a `Diagram` returns a description of itself, not
 * markup. `Diagram` reads its children's descriptions, builds the model, and
 * renders an outline of the diagram with the model beside it as JSON. The
 * page's script (`client.ts`) then draws the diagram in the browser, where
 * the boxes can be measured.
 */

/** Anything Solid can render. */
type SolidElement = ReturnType<Component>;

type Props = Readonly<Record<string, unknown>>;

/** A component of the diagram language. */
type DiagramComponent = (props: Props) => SolidElement;

/**
 * `<` as JSON writes it when asked to escape it
 *
 * Not `String.raw`: the test transform reads the escape in a raw template
 * as the character, which would undo the escaping.
 */
// oxlint-disable-next-line unicorn/prefer-string-raw -- see above
const LESS_THAN = "\\u003c";

/** The descriptors made here, so one is told from any other object. */
const described = new WeakSet<object>();

const isDescriptor = (value: unknown): value is Descriptor =>
  typeof value === "object" && value !== null && described.has(value);

/**
 * Solid's server renderer hands whatever a component returns to its parent
 * untouched, and only the parent (here, `Diagram`) decides what to do with
 * it. So a descriptor can stand where Solid's types expect an element.
 */
const isElement = (value: unknown): value is SolidElement =>
  value !== undefined;

const asElement = (value: unknown): SolidElement =>
  isElement(value) ? value : undefined;

const escapeHtml = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** The descriptors among a component's children; text between is dropped. */
function descriptorsIn(children: unknown): Descriptor[] {
  if (Array.isArray(children)) {
    return children.flatMap((child: unknown) => descriptorsIn(child));
  }
  return isDescriptor(children) ? [children] : [];
}

/**
 * The HTML of rendered children
 *
 * On the server Solid renders an element to an object with its HTML in `t`,
 * and leaves text as strings.
 */
function htmlOf(children: unknown): string {
  if (typeof children === "string") {
    return escapeHtml(children);
  }
  if (typeof children === "number") {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map((child: unknown) => htmlOf(child)).join("");
  }
  return typeof children === "object" &&
    children !== null &&
    "t" in children &&
    typeof children.t === "string"
    ? children.t
    : "";
}

function bodyOf(children: unknown): Body | undefined {
  const html = htmlOf(children).trim();
  return html === "" ? undefined : { html };
}

/** The attributes of an element: its props without the children. */
function attributesOf(props: Props): Record<string, unknown> {
  return untrack(() =>
    Object.fromEntries(
      Object.keys(props)
        .filter((name) => name !== "children")
        .map((name) => [name, props[name]]),
    ),
  );
}

/** Describes an element. Its children are read once, here. */
function describe(
  type: DescriptorType,
  kind: string,
  props: Props,
): Descriptor {
  const isRelationship = type === "edge" || type === "flow";
  const children: unknown = isRelationship ? undefined : props["children"];
  const descriptor: Descriptor = {
    body: type === "node" ? bodyOf(children) : undefined,
    children: type === "node" ? [] : descriptorsIn(children),
    kind,
    props: attributesOf(props),
    type,
  };
  described.add(descriptor);
  return descriptor;
}

const describing =
  (type: DescriptorType, kind = ""): DiagramComponent =>
  (props) =>
    asElement(describe(type, kind, props));

/** The things and containers as a nested list, for a page without script. */
function outline(items: readonly DiagramItem[]): string {
  if (items.length === 0) {
    return "";
  }
  const rows = items.map((item) => {
    const detail =
      item.detail === undefined ? "" : `: ${escapeHtml(item.detail)}`;
    const name = escapeHtml(item.label === "" ? item.kind : item.label);
    return `<li><b>${name}</b> (${escapeHtml(item.kind)})${detail}${outline(item.children)}</li>`;
  });
  return `<ul>${rows.join("")}</ul>`;
}

/**
 * A diagram: things, the zones they belong to, and the arrows between them
 *
 * Renders an element marked `data-diagram` that holds the outline and, as
 * JSON, the model. The JSON cannot end its script element early, because
 * every `<` in it is written as an escape.
 */
const Diagram: DiagramComponent = (props) => {
  const model = buildModel(describe("diagram", "", props));
  const json = JSON.stringify(model).replaceAll("<", LESS_THAN);
  const title =
    model.title === undefined
      ? ""
      : `<p class="dg-title">${escapeHtml(model.title)}</p>`;
  const summary =
    model.summary === undefined
      ? ""
      : `<p class="dg-summary">${escapeHtml(model.summary)}</p>`;
  return asElement(
    ssr(
      [
        '<div data-diagram><figure class="dg-figure not-content">',
        `<figcaption>${title}${summary}</figcaption>`,
        `<div class="dg-outline">${outline(model.items)}</div>`,
        `</figure><script type="application/json">${json}</script></div>`,
      ].join(""),
    ),
  );
};

/**
 * Every component of the diagram language, by element name
 *
 * Give it to an MDX renderer as its components, and a document can write
 * `<Diagram>` without importing anything.
 */
const diagramComponents: Readonly<Record<string, DiagramComponent>> = {
  Boundary: describing("group", "boundary"),
  Diagram,
  Edge: describing("edge"),
  Flow: describing("flow"),
  Nest: describing("nest"),
  Zone: describing("group", "zone"),
  ...Object.fromEntries(
    KINDS.map((kind) => [
      kind.name,
      describing("node", kind.name.toLowerCase()),
    ]),
  ),
};

export { Diagram, diagramComponents };
export type { DiagramComponent };
