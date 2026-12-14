import type { Direction, Shape, Tone } from "./vocabulary";

import { isShape, isTone, kindOf } from "./vocabulary";

/*
 * A diagram as plain data. Every front end (the Solid components, an editor
 * reading MDX source) describes what was written as `Descriptor`s, and
 * `buildModel` turns them into the one `DiagramModel` the view draws. The
 * model survives a trip through JSON.
 */

/** The prose written inside an element, as HTML or as plain text. */
type Body = { readonly html: string } | { readonly text: string };

type DescriptorType = "diagram" | "edge" | "flow" | "group" | "nest" | "node";

/** One element as written, before ids, colours and arrows are worked out. */
interface Descriptor {
  readonly body?: Body | undefined;
  readonly children: readonly Descriptor[];
  /**
   * For a thing, its kind (the element name in lower case). For a group,
   * `zone` or `boundary`. Unused otherwise.
   */
  readonly kind: string;
  /** The attributes, with whatever values the front end could read. */
  readonly props: Readonly<Record<string, unknown>>;
  readonly type: DescriptorType;
}

/** A thing or a container, placed in the diagram. */
interface DiagramItem {
  readonly body?: Body | undefined;
  /** What a container holds. Empty for a thing. */
  readonly children: readonly DiagramItem[];
  /** Source code, shown as written in the hover card and dialog. */
  readonly code?: string | undefined;
  readonly cost?: string | undefined;
  readonly detail?: string | undefined;
  /** Extra rows for the detail dialog, as name and value. */
  readonly facts: readonly (readonly [name: string, value: string])[];
  /** The kind whose icon to draw. Unset for a container. */
  readonly icon?: string | undefined;
  readonly id: string;
  /** What it is called in the hover card and dialog, such as `service`. */
  readonly kind: string;
  readonly label: string;
  readonly shape: Shape;
  readonly status?: string | undefined;
  /** The tag before a container's label, such as `VPC`. */
  readonly tag?: string | undefined;
  readonly team?: string | undefined;
  readonly tech?: string | undefined;
  readonly tone?: Tone | undefined;
  readonly type: "boundary" | "node" | "zone";
}

/** One arrow. Both ends name an item of the diagram. */
interface DiagramEdge {
  readonly dashed: boolean;
  readonly from: string;
  readonly label?: string | undefined;
  readonly to: string;
  readonly tone?: Tone | undefined;
}

interface LegendEntry {
  readonly text: string;
  readonly tone: Tone;
}

interface DiagramModel {
  readonly direction: Direction;
  readonly edges: readonly DiagramEdge[];
  readonly items: readonly DiagramItem[];
  readonly legend: readonly LegendEntry[];
  readonly summary?: string | undefined;
  readonly title?: string | undefined;
  /** What could not be drawn as written, in words for the author. */
  readonly warnings: readonly string[];
}

/** An arrow as written: either end may name several elements. */
interface Link {
  readonly dashed: boolean;
  readonly from: readonly string[];
  readonly label: string | undefined;
  readonly to: readonly string[];
  readonly tone: Tone | undefined;
}

/** What `buildModel` gathers while it walks the descriptors. */
interface Build {
  readonly ids: Set<string>;
  readonly links: Link[];
  readonly warnings: string[];
}

/** A value as text, or `undefined` when it has none to show. */
function textOf(value: unknown): string | undefined {
  if (typeof value === "number") {
    return String(value);
  }
  return typeof value === "string" && value !== "" ? value : undefined;
}

/** The names in a comma separated list, or in an array. */
function namesOf(value: unknown): string[] {
  const parts = Array.isArray(value) ? value : (textOf(value) ?? "").split(",");
  return parts.flatMap((part: unknown) => {
    const name = textOf(part)?.trim();
    return name === undefined || name === "" ? [] : [name];
  });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The rows of an object attribute whose values are text. */
function rowsOf(value: unknown): [string, string][] {
  if (!isRecord(value)) {
    return [];
  }
  return Object.entries(value).flatMap(([name, entry]): [string, string][] => {
    const row = textOf(entry);
    return row === undefined ? [] : [[name, row]];
  });
}

const toneOf = (value: unknown): Tone | undefined =>
  isTone(value) ? value : undefined;

/** Whether a flag attribute such as `dashed` is on. */
const isOn = (value: unknown): boolean => value === true || value === "true";

/**
 * The id of an element: the one written, or a made-up one
 *
 * An id used twice is reported, and the second element gets a made-up id so
 * that both are still drawn.
 */
function claimId(written: unknown, prefix: string, build: Build): string {
  const wanted = textOf(written);
  if (wanted !== undefined && !build.ids.has(wanted)) {
    build.ids.add(wanted);
    return wanted;
  }
  if (wanted !== undefined) {
    build.warnings.push(`Two elements have the id "${wanted}".`);
  }
  let count = build.ids.size + 1;
  while (build.ids.has(`${prefix}${String(count)}`)) {
    count += 1;
  }
  const made = `${prefix}${String(count)}`;
  build.ids.add(made);
  return made;
}

/** The badges and notes any thing or container can carry. */
function detailsOf(
  descriptor: Descriptor,
): Pick<
  DiagramItem,
  "body" | "cost" | "detail" | "facts" | "status" | "team" | "tech"
> {
  const { body, props } = descriptor;
  return {
    body,
    cost: textOf(props["cost"]),
    detail: textOf(props["detail"]),
    facts: rowsOf(props["facts"]),
    status: textOf(props["status"]),
    team: textOf(props["team"]),
    tech: textOf(props["tech"]),
  };
}

function nodeOf(
  descriptor: Descriptor,
  zoneTone: Tone | undefined,
  build: Build,
): DiagramItem {
  const { props } = descriptor;
  const kind = kindOf(descriptor.kind);
  const id = claimId(props["id"], "node-", build);
  return {
    ...detailsOf(descriptor),
    children: [],
    code: textOf(props["code"]),
    icon: kind === undefined ? undefined : descriptor.kind,
    id,
    kind: descriptor.kind,
    label: textOf(props["label"]) ?? id,
    shape: isShape(props["shape"]) ? props["shape"] : (kind?.shape ?? "box"),
    tone: toneOf(props["tone"]) ?? zoneTone ?? kind?.tone ?? "grey",
    type: "node",
  };
}

/**
 * Folds the children of a `Nest` so each container holds the next
 *
 * A thing cannot hold anything, so it stays beside what follows it.
 */
function fold(children: readonly Descriptor[]): readonly Descriptor[] {
  let inner: readonly Descriptor[] = [];
  for (const child of children.toReversed()) {
    inner =
      child.type === "group"
        ? [{ ...child, children: [...child.children, ...inner] }]
        : [child, ...inner];
  }
  return inner;
}

function linkOf(descriptor: Descriptor): Link[] {
  const { props } = descriptor;
  const dashed = isOn(props["dashed"]);
  const tone = toneOf(props["tone"]);
  if (descriptor.type === "edge") {
    return [
      {
        dashed,
        from: namesOf(props["from"]),
        label: textOf(props["label"]),
        to: namesOf(props["to"]),
        tone,
      },
    ];
  }
  const steps = (textOf(props["path"]) ?? "")
    .split(">")
    .map((step) => namesOf(step));
  return steps.slice(1).map((to, index) => ({
    dashed,
    from: steps[index] ?? [],
    label: undefined,
    to,
    tone,
  }));
}

/** The things and containers among `children`, in source order. */
function itemsOf(
  children: readonly Descriptor[],
  zoneTone: Tone | undefined,
  build: Build,
): DiagramItem[] {
  return children.flatMap((child): DiagramItem[] => {
    if (child.type === "node") {
      return [nodeOf(child, zoneTone, build)];
    }
    if (child.type === "group") {
      // oxlint-disable-next-line no-use-before-define -- the two recurse
      return [groupOf(child, zoneTone, build)];
    }
    if (child.type === "nest") {
      return itemsOf(fold(child.children), zoneTone, build);
    }
    if (child.type === "diagram") {
      build.warnings.push("A diagram cannot hold another diagram.");
      return [];
    }
    build.links.push(...linkOf(child));
    return [];
  });
}

function groupOf(
  descriptor: Descriptor,
  zoneTone: Tone | undefined,
  build: Build,
): DiagramItem {
  const { props } = descriptor;
  const type = descriptor.kind === "boundary" ? "boundary" : "zone";
  const tone = type === "zone" ? (toneOf(props["tone"]) ?? zoneTone) : zoneTone;
  const tag = textOf(props["kind"]);
  // The id is claimed before the children's, so ids follow source order.
  const id = claimId(props["id"], "group-", build);
  return {
    ...detailsOf(descriptor),
    children: itemsOf(descriptor.children, tone, build),
    id,
    kind: tag ?? type,
    label: textOf(props["label"]) ?? "",
    shape: "box",
    tag,
    tone,
    type,
  };
}

/** The arrows the links stand for, leaving out any with an unknown end. */
function edgesOf(build: Build): DiagramEdge[] {
  return build.links.flatMap((link) =>
    link.from.flatMap((from) =>
      link.to.flatMap((to): DiagramEdge[] => {
        const unknown = [from, to].find((name) => !build.ids.has(name));
        if (unknown !== undefined) {
          build.warnings.push(
            `No element has the id "${unknown}" (${from} > ${to}).`,
          );
          return [];
        }
        return [
          { dashed: link.dashed, from, label: link.label, to, tone: link.tone },
        ];
      }),
    ),
  );
}

function legendOf(value: unknown): LegendEntry[] {
  return rowsOf(value).flatMap(([tone, text]): LegendEntry[] =>
    isTone(tone) ? [{ text, tone }] : [],
  );
}

/**
 * Works out the diagram a `Diagram` descriptor stands for
 *
 * Ids are made up for elements without one, colours pass down from zones,
 * `Nest` is folded, and each `Edge` and `Flow` becomes one arrow per pair of
 * ends. Mistakes the author can fix (an arrow to an id that is not there, an
 * id used twice) become `warnings`; the rest of the diagram is still built.
 *
 * @param root - The `Diagram` element.
 * @param warnings - Problems the front end found while reading the source.
 */
function buildModel(
  root: Descriptor,
  warnings: readonly string[] = [],
): DiagramModel {
  const build: Build = { ids: new Set(), links: [], warnings: [...warnings] };
  const items = itemsOf(root.children, undefined, build);
  const edges = edgesOf(build);
  return {
    direction: root.props["direction"] === "right" ? "right" : "down",
    edges,
    items,
    legend: legendOf(root.props["legend"]),
    summary: textOf(root.props["summary"]),
    title: textOf(root.props["title"]),
    warnings: build.warnings,
  };
}

/** Every item of the diagram, containers before what they hold. */
function flatten(items: readonly DiagramItem[]): DiagramItem[] {
  return items.flatMap((item) => [item, ...flatten(item.children)]);
}

const isItems = (value: unknown): value is readonly DiagramItem[] =>
  Array.isArray(value) &&
  value.every(
    (item: unknown) =>
      isRecord(item) &&
      typeof item["id"] === "string" &&
      typeof item["label"] === "string" &&
      Array.isArray(item["facts"]) &&
      isItems(item["children"]),
  );

/**
 * Whether a value read from JSON has the shape of a model
 *
 * It checks what the view relies on to not throw, not every field: the
 * model was written by `buildModel`, and this guards against a page that was
 * cut short.
 */
const isDiagramModel = (value: unknown): value is DiagramModel =>
  isRecord(value) &&
  isItems(value["items"]) &&
  Array.isArray(value["edges"]) &&
  Array.isArray(value["legend"]) &&
  Array.isArray(value["warnings"]);

export { buildModel, flatten, isDiagramModel };
export type {
  Body,
  Descriptor,
  DescriptorType,
  DiagramEdge,
  DiagramItem,
  DiagramModel,
  LegendEntry,
};
