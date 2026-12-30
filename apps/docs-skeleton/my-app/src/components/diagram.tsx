import type {
  Descriptor,
  DescriptorType,
  DiagramItem,
  DiagramModel,
} from "@ryangreenup/diagram";
import type { JSX } from "@solidjs/web";

import { buildModel, KINDS } from "@ryangreenup/diagram";
import { createSignal, For, omit, Show, untrack } from "solid-js";

import { cn } from "../lib/cn";
import { drawLoaded } from "../lib/draw-loaded";

type DiagramElementProps = Readonly<Record<string, unknown>> & {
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
    return mark;
  };
}

const isMark = (value: unknown): value is Mark =>
  typeof value === "object" && value !== null && marks.has(value);

const isAccessor = (value: unknown): value is () => unknown =>
  typeof value === "function";

// Text and anything that isn't a diagram element is dropped, like the whitespace MDX keeps between tags.
function marksIn(children: unknown): Mark[] {
  if (isAccessor(children)) {
    return marksIn(children());
  }
  if (Array.isArray(children)) {
    return children.flatMap((child) => marksIn(child));
  }
  return isMark(children) ? [children] : [];
}

interface Source {
  root: Descriptor;
  // A thing's prose, read lazily so it renders where `Diagram` puts it.
  bodies: (() => JSX.Element)[];
}

function sourceOf(diagram: Mark): Source {
  const bodies: Source["bodies"] = [];
  const describe = ({ role, props }: Mark): Descriptor => {
    const isNode = role.type === "node";
    const isRelationship = role.type === "edge" || role.type === "flow";
    if (isNode) {
      bodies.push(() => props.children);
    }
    const attributes = omit(props, "children");
    return {
      children:
        isNode || isRelationship
          ? []
          : marksIn(props.children).map((mark) => describe(mark)),
      kind: role.kind,
      props: { ...attributes },
      type: role.type,
    };
  };
  return { root: describe(diagram), bodies };
}

// Bodies follow the order `sourceOf` met the things in, which is the order of `walk` here.
function withBodies(root: Descriptor, html: readonly string[]): Descriptor {
  let next = 0;
  const walk = (descriptor: Descriptor): Descriptor => {
    if (descriptor.type === "node") {
      const body = html[next]?.trim();
      next += 1;
      return body ? { ...descriptor, body: { html: body } } : descriptor;
    }
    return {
      ...descriptor,
      children: descriptor.children.map((child) => walk(child)),
    };
  };
  return walk(root);
}

function Outline(props: { items: readonly DiagramItem[] }): JSX.Element {
  return (
    <Show when={props.items.length > 0}>
      <ul>
        <For each={props.items}>
          {(item) => (
            <li>
              <b>{item.label === "" ? item.kind : item.label}</b> ({item.kind})
              {(item.detail ?? "") === "" ? "" : `: ${item.detail}`}
              <Outline items={item.children} />
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

/**
 * An architecture diagram: things, the zones they belong to, and the arrows between them.
 *
 * The server renders an outline; the browser lays the diagram out once it can measure the boxes.
 */
function Diagram(props: DiagramElementProps): JSX.Element {
  const source = untrack(() =>
    sourceOf({ role: { type: "diagram", kind: "" }, props }),
  );
  const outline: DiagramModel = buildModel(source.root);
  const [drawn, setDrawn] = createSignal(false);
  let host!: HTMLDivElement;
  let bodies!: HTMLDivElement;

  // The view and its layout engine are large, so pages without a diagram never load them.
  drawLoaded({
    host: () => host,
    load: () => import("@ryangreenup/diagram/view"),
    draw: ({ mountDiagram }) => {
      const html = Array.from(bodies.children, (body) => body.innerHTML);
      const stop = mountDiagram(
        host,
        buildModel(withBodies(source.root, html)),
      );
      setDrawn(true);
      return stop;
    },
  });

  return (
    <div
      class={cn(
        "fd-diagram not-prose my-6",
        typeof props.class === "string" && props.class,
      )}
    >
      <Show when={!drawn()}>
        <figure class="dg-figure">
          <figcaption>
            <Show when={outline.title}>
              <p class="dg-title">{outline.title}</p>
            </Show>
            <Show when={outline.summary}>
              <p class="dg-summary">{outline.summary}</p>
            </Show>
          </figcaption>
          <div class="dg-outline">
            <Outline items={outline.items} />
          </div>
        </figure>
      </Show>
      <div ref={host} />
      <div ref={bodies} hidden>
        <For each={source.bodies}>{(body) => <div>{body()}</div>}</For>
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
const diagramComponents: Readonly<Record<string, DiagramElement>> = {
  Diagram,
  Boundary: defineElement({ type: "group", kind: "boundary" }),
  Zone: defineElement({ type: "group", kind: "zone" }),
  Nest: defineElement({ type: "nest", kind: "" }),
  Edge: defineElement({ type: "edge", kind: "" }),
  Flow: defineElement({ type: "flow", kind: "" }),
  ...things,
};

export type { DiagramElementProps };
export { Diagram, diagramComponents };
