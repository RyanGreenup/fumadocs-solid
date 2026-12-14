import type { JSX } from "@solidjs/web";

import {
  buildModel,
  KINDS,
  type Descriptor,
  type DescriptorType,
  type DiagramItem,
  type DiagramModel,
} from "@ryangreenup/diagram";
import { createSignal, onSettled, Show, untrack } from "solid-js";

import { cn } from "../lib/cn";

export type DiagramElementProps = Readonly<Record<string, unknown>> & {
  children?: JSX.Element;
};

type DiagramElement = (props: DiagramElementProps) => JSX.Element;

interface Role {
  type: DescriptorType;
  kind: string;
}

const marks = new WeakSet<object>();

// What an element inside `Diagram` returns: only `Diagram` reads it, so it renders nothing anywhere.
interface Mark {
  role: Role;
  props: DiagramElementProps;
}

function defineElement(role: Role): DiagramElement {
  return (props) => {
    const mark: Mark = { role, props };
    marks.add(mark);
    return mark as unknown as JSX.Element;
  };
}

const isMark = (value: unknown): value is Mark =>
  typeof value === "object" && value !== null && marks.has(value);

// Text and anything that isn't a diagram element is dropped, like the whitespace MDX keeps between tags.
function marksIn(children: unknown): Mark[] {
  if (typeof children === "function") return marksIn(children());
  if (Array.isArray(children)) return children.flatMap(marksIn);
  return isMark(children) ? [children] : [];
}

function attributesOf(props: DiagramElementProps): Record<string, unknown> {
  return Object.fromEntries(
    Object.keys(props)
      .filter((name) => name !== "children")
      .map((name) => [name, props[name]]),
  );
}

interface Source {
  root: Descriptor;
  // A thing's prose, read lazily so it renders where `Diagram` puts it.
  bodies: (() => JSX.Element)[];
}

function sourceOf(props: DiagramElementProps): Source {
  const bodies: Source["bodies"] = [];
  const describe = ({ role, props }: Mark): Descriptor => {
    const isNode = role.type === "node";
    const isRelationship = role.type === "edge" || role.type === "flow";
    if (isNode) bodies.push(() => props.children);
    return {
      children:
        isNode || isRelationship ? [] : marksIn(props.children).map(describe),
      kind: role.kind,
      props: attributesOf(props),
      type: role.type,
    };
  };
  const root: Descriptor = {
    children: marksIn(props.children).map(describe),
    kind: "",
    props: attributesOf(props),
    type: "diagram",
  };
  return { root, bodies };
}

// Bodies follow the order `sourceOf` met the things in, which is the order of `walk` here.
function withBodies(root: Descriptor, html: readonly string[]): Descriptor {
  let next = 0;
  const walk = (descriptor: Descriptor): Descriptor => {
    if (descriptor.type === "node") {
      const body = html[next++]?.trim();
      return body ? { ...descriptor, body: { html: body } } : descriptor;
    }
    return { ...descriptor, children: descriptor.children.map(walk) };
  };
  return walk(root);
}

function Outline(props: { items: readonly DiagramItem[] }) {
  return (
    <Show when={props.items.length > 0}>
      <ul>
        {props.items.map((item) => (
          <li>
            <b>{item.label === "" ? item.kind : item.label}</b> ({item.kind})
            {item.detail ? `: ${item.detail}` : ""}
            <Outline items={item.children} />
          </li>
        ))}
      </ul>
    </Show>
  );
}

/**
 * An architecture diagram: things, the zones they belong to, and the arrows between them.
 *
 * The server renders an outline; the browser lays the diagram out once it can measure the boxes.
 */
export function Diagram(props: DiagramElementProps) {
  const source = untrack(() => sourceOf(props));
  const outline: DiagramModel = buildModel(source.root);
  const [drawn, setDrawn] = createSignal(false);
  let host!: HTMLDivElement;
  let bodies!: HTMLDivElement;

  onSettled(() => {
    let stop: (() => void) | undefined;
    // The view and its layout engine are large, so pages without a diagram never load them.
    void import("@ryangreenup/diagram/view").then(({ mountDiagram }) => {
      if (!host.isConnected) return;
      const html = Array.from(bodies.children, (body) => body.innerHTML);
      stop = mountDiagram(host, buildModel(withBodies(source.root, html)));
      setDrawn(true);
    });
    return () => stop?.();
  });

  return (
    <div
      class={cn("fd-diagram not-prose my-6", props.class as string | undefined)}
    >
      <Show when={!drawn()}>
        <figure class="dg-figure">
          <figcaption>
            {outline.title && <p class="dg-title">{outline.title}</p>}
            {outline.summary && <p class="dg-summary">{outline.summary}</p>}
          </figcaption>
          <div class="dg-outline">
            <Outline items={outline.items} />
          </div>
        </figure>
      </Show>
      <div ref={host} />
      <div ref={bodies} hidden>
        {source.bodies.map((body) => (
          <div>{body()}</div>
        ))}
      </div>
    </div>
  );
}

const things = Object.fromEntries(
  KINDS.map((kind) => [
    kind.name,
    defineElement({ type: "node", kind: kind.name.toLowerCase() }),
  ]),
);

// Given to MDX as components, so a page writes `<Diagram>` without an import.
export const diagramComponents: Readonly<Record<string, DiagramElement>> = {
  Diagram,
  Boundary: defineElement({ type: "group", kind: "boundary" }),
  Zone: defineElement({ type: "group", kind: "zone" }),
  Nest: defineElement({ type: "nest", kind: "" }),
  Edge: defineElement({ type: "edge", kind: "" }),
  Flow: defineElement({ type: "flow", kind: "" }),
  ...things,
};
