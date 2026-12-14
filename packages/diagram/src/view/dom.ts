import type { DiagramItem } from "../model";

import { kindOf } from "../vocabulary";

/*
 * Small DOM builders for the view. All text from the model goes in through
 * `textContent`, so nothing an author wrote is read as HTML.
 */

const SVG = "http://www.w3.org/2000/svg";

/** An element with a class and, optionally, text or children. */
function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  content: string | readonly (Node | string | undefined)[] = [],
): HTMLElementTagNameMap[Tag] {
  const node = document.createElement(tag);
  if (className !== "") {
    node.className = className;
  }
  if (typeof content === "string") {
    node.textContent = content;
  } else {
    node.append(...content.filter((child) => child !== undefined));
  }
  return node;
}

/** A button that does not submit anything. */
function button(
  className: string,
  content: string | readonly (Node | string | undefined)[],
): HTMLButtonElement {
  const node = element("button", className, content);
  node.type = "button";
  return node;
}

/** An SVG element with the given attributes. */
function svg(
  tag: string,
  attributes: Readonly<Record<string, string>>,
  children: readonly SVGElement[] = [],
): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

/** The icon of a kind of thing, or nothing for a kind without one. */
function icon(kind: string | undefined): SVGElement | undefined {
  const spec = kind === undefined ? undefined : kindOf(kind);
  if (spec === undefined) {
    return undefined;
  }
  const path = svg("path", { d: spec.icon });
  return svg(
    "svg",
    { "aria-hidden": "true", class: "dg-icon", viewBox: "0 0 16 16" },
    [path],
  );
}

const TEAM_ICON =
  "M5 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM1.5 9.5c0-2 1.5-3 3.5-3s3.5 1 3.5 3";

function teamIcon(): SVGElement {
  const path = svg("path", { d: TEAM_ICON });
  return svg("svg", { "aria-hidden": "true", viewBox: "0 0 10 10" }, [path]);
}

/** The status, team, cost and tech badges of an item, if it has any. */
function badges(item: DiagramItem): HTMLElement | undefined {
  const parts: HTMLElement[] = [];
  if (item.status !== undefined) {
    const status = element("span", "dg-badge dg-status", item.status);
    status.dataset["status"] = item.status;
    parts.push(status);
  }
  if (item.team !== undefined) {
    parts.push(element("span", "dg-badge dg-team", [teamIcon(), item.team]));
  }
  if (item.cost !== undefined) {
    parts.push(element("span", "dg-badge dg-cost", item.cost));
  }
  if (item.tech !== undefined) {
    parts.push(element("span", "dg-badge dg-tech", item.tech));
  }
  return parts.length === 0 ? undefined : element("span", "dg-badges", parts);
}

/** The line over a card or dialog that says what kind of thing it is. */
function eyebrow(item: DiagramItem): HTMLElement {
  return element("span", "dg-eyebrow", [icon(item.icon), item.kind]);
}

/**
 * The prose an author wrote inside an element
 *
 * Prose from the Solid components is HTML that the MDX compiler rendered
 * from the author's own Markdown, on the page it is part of. Prose read from
 * source by an editor is plain text.
 */
function prose(item: DiagramItem, className: string): HTMLElement | undefined {
  const { body } = item;
  if (body === undefined) {
    return undefined;
  }
  if ("text" in body) {
    return element("p", className, body.text);
  }
  const node = element("div", className);
  node.innerHTML = body.html;
  return node;
}

/** The source code of a thing, as written, or nothing when it has none. */
function code(item: DiagramItem, className: string): HTMLElement | undefined {
  if (item.code === undefined) {
    return undefined;
  }
  return element("pre", `dg-code ${className}`, [
    element("code", "", item.code),
  ]);
}

export { badges, button, code, element, eyebrow, icon, prose, svg };
