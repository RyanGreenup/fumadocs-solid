"use client";

import {
  buildModel,
  KINDS,
  type Descriptor,
  type DescriptorType,
  type DiagramItem,
} from "@ryangreenup/diagram";
import { mountDiagram } from "@ryangreenup/diagram/view";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { cn } from "../lib/cn";

export type DiagramElementProps = Readonly<Record<string, unknown>> & {
  children?: ReactNode;
};

type DiagramElement = (props: DiagramElementProps) => ReactNode;

interface Role {
  type: DescriptorType;
  kind: string;
}

const roles = new Map<unknown, Role>();

function defineElement(name: string, role: Role): DiagramElement {
  // Only `Diagram` reads these elements; rendered anywhere else they show nothing.
  const element: DiagramElement = () => null;
  Object.defineProperty(element, "name", { value: name });
  roles.set(element, role);
  return element;
}

interface Walk {
  bodies: ReactNode[];
  html: readonly string[] | undefined;
}

function attributesOf(props: DiagramElementProps): Record<string, unknown> {
  const { children: _, ...rest } = props;
  return rest;
}

function hasContent(node: ReactNode): boolean {
  return Children.toArray(node).some(
    (child) => typeof child !== "string" || child.trim() !== "",
  );
}

function describe(
  element: ReactElement<DiagramElementProps>,
  role: Role,
  walk: Walk,
): Descriptor {
  const { props } = element;
  let body: Descriptor["body"];
  if (role.type === "node" && hasContent(props.children)) {
    const index = walk.bodies.push(props.children) - 1;
    body = { html: walk.html?.[index] ?? "" };
  }
  const isContainer =
    role.type !== "node" && role.type !== "edge" && role.type !== "flow";
  return {
    body,
    children: isContainer ? descriptorsIn(props.children, walk) : [],
    kind: role.kind,
    props: attributesOf(props),
    type: role.type,
  };
}

// Anything that isn't a diagram element (a fragment, or a wrapper MDX adds) is
// looked through, so its diagram elements still count.
function descriptorsIn(children: ReactNode, walk: Walk): Descriptor[] {
  return Children.toArray(children).flatMap((child): Descriptor[] => {
    if (!isValidElement<DiagramElementProps>(child)) return [];
    const role = roles.get(child.type);
    if (role) return [describe(child, role, walk)];
    return descriptorsIn(child.props.children, walk);
  });
}

function modelOf(props: DiagramElementProps, html?: readonly string[]) {
  const walk: Walk = { bodies: [], html };
  const root: Descriptor = {
    children: descriptorsIn(props.children, walk),
    kind: "",
    props: attributesOf(props),
    type: "diagram",
  };
  return { model: buildModel(root), bodies: walk.bodies };
}

function Outline({ items }: { items: readonly DiagramItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <b>{item.label === "" ? item.kind : item.label}</b> ({item.kind})
          {item.detail && `: ${item.detail}`}
          <Outline items={item.children} />
        </li>
      ))}
    </ul>
  );
}

export function Diagram(props: DiagramElementProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const bodiesRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  const { model, bodies } = modelOf(props);

  const stopRef = useRef<() => void>(undefined);
  const drawnKeyRef = useRef("");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const html = Array.from(
      bodiesRef.current?.children ?? [],
      (body) => body.innerHTML,
    );
    const next = modelOf(props, html).model;
    const key = JSON.stringify(next);
    if (key === drawnKeyRef.current) return;
    stopRef.current?.();
    stopRef.current = mountDiagram(host, next);
    drawnKeyRef.current = key;
    setDrawn(true);
  });

  useEffect(
    () => () => {
      stopRef.current?.();
      stopRef.current = undefined;
      drawnKeyRef.current = "";
    },
    [],
  );

  return (
    <div className={cn("fd-diagram not-prose my-6", props.className as string)}>
      {!drawn && (
        <figure className="dg-figure">
          {model.title && <p className="dg-title">{model.title}</p>}
          {model.summary && <p className="dg-summary">{model.summary}</p>}
          <div className="dg-outline">
            <Outline items={model.items} />
          </div>
        </figure>
      )}
      <div ref={hostRef} />
      <div ref={bodiesRef} hidden>
        {bodies.map((body, i) => (
          <div key={i}>{body}</div>
        ))}
      </div>
    </div>
  );
}

export const Boundary = defineElement("Boundary", {
  type: "group",
  kind: "boundary",
});
export const Zone = defineElement("Zone", { type: "group", kind: "zone" });
export const Nest = defineElement("Nest", { type: "nest", kind: "" });
export const Edge = defineElement("Edge", { type: "edge", kind: "" });
export const Flow = defineElement("Flow", { type: "flow", kind: "" });

const things = Object.fromEntries(
  KINDS.map((kind) => [
    kind.name,
    defineElement(kind.name, { type: "node", kind: kind.name.toLowerCase() }),
  ]),
);

// In the MDX components map, pages can write `<Diagram>` without an import.
export const diagramComponents: Readonly<Record<string, DiagramElement>> = {
  Diagram,
  Boundary,
  Zone,
  Nest,
  Edge,
  Flow,
  ...things,
};
