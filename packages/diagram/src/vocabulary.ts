/*
 * The diagram language as data: which elements exist, what each attribute
 * means and which values it takes. The view draws from it, the components
 * are made from it, and an editor can complete from it.
 */

/** The colours a zone, a thing or an arrow can take. */
const TONES = ["blue", "green", "orange", "violet", "red", "grey"] as const;
type Tone = (typeof TONES)[number];

/** The lifecycle badges. `planned` also dashes the outline. */
const STATUSES = ["live", "beta", "planned", "deprecated"] as const;

/** Which way the layers of a diagram run. */
const DIRECTIONS = ["down", "right"] as const;
type Direction = (typeof DIRECTIONS)[number];

/** The outline of a thing. */
const SHAPES = ["box", "pill", "hex"] as const;
type Shape = (typeof SHAPES)[number];

/** A kind of thing: its element name picks the icon, shape and colour. */
interface KindSpec {
  /** The path of its icon, drawn in a 16 by 16 box. */
  readonly icon: string;
  readonly info: string;
  /** The element name, such as `Service`. */
  readonly name: string;
  readonly shape: Shape;
  /** Its colour outside a toned zone. */
  readonly tone: Tone;
}

const KINDS: readonly KindSpec[] = [
  {
    icon: "M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 14c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5",
    info: "A person or program that calls the system.",
    name: "Client",
    shape: "pill",
    tone: "grey",
  },
  {
    icon: "M4.5 12.5a3 3 0 0 1-.4-6 4 4 0 0 1 7.7 1 2.5 2.5 0 0 1-.3 5Z",
    info: "A system someone else runs.",
    name: "External",
    shape: "box",
    tone: "grey",
  },
  {
    icon: "M2 8h8M7.5 5.5 10 8l-2.5 2.5M13 3v10",
    info: "The way in: a load balancer, an API gateway, a proxy.",
    name: "Gateway",
    shape: "box",
    tone: "grey",
  },
  {
    icon: "M2 8h4M6 8l3.5-4H14M6 8l3.5 4H14",
    info: "Sends each request to the part that handles it.",
    name: "Router",
    shape: "hex",
    tone: "blue",
  },
  {
    icon: "M3 3h10v10H3ZM6 6h4v4H6Z",
    info: "A long-running program that answers requests.",
    name: "Service",
    shape: "box",
    tone: "blue",
  },
  {
    icon: "M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3",
    info: "A program that works in the background.",
    name: "Worker",
    shape: "box",
    tone: "blue",
  },
  {
    icon: "M4 3h1.5l5 10H12M4.5 13l3-5.5",
    info: "Code that runs on demand, such as a lambda.",
    name: "Function",
    shape: "box",
    tone: "blue",
  },
  {
    icon: "M8 2l5.5 3v6L8 14l-5.5-3V5ZM2.5 5 8 8l5.5-3M8 8v6",
    info: "A part of a program: a package, a crate, a handler.",
    name: "Module",
    shape: "box",
    tone: "blue",
  },
  {
    icon: "M3 4.5C3 3.1 5.2 2 8 2s5 1.1 5 2.5v7C13 12.9 10.8 14 8 14s-5-1.1-5-2.5ZM3 4.5C3 5.9 5.2 7 8 7s5-1.1 5-2.5M3 8c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5",
    info: "A database.",
    name: "Database",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M9 2 4 9h4l-1 5 5-7H8Z",
    info: "A fast copy of data kept elsewhere.",
    name: "Cache",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M2 4.5h4L7.5 6H14v6.5H2Z",
    info: "Files or objects: a bucket, a volume.",
    name: "Store",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M2 5.5h3v5H2ZM6.5 5.5h3v5h-3ZM11 5.5h3v5h-3Z",
    info: "A queue or stream of messages.",
    name: "Queue",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M8 2.5 14 6 8 9.5 2 6ZM2 9.5 8 13l6-3.5",
    info: "State held in memory.",
    name: "State",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M8 2l6 6-6 6-6-6ZM8 6v4M6 8h4",
    info: "A trained model or its files.",
    name: "Model",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M4 2h5l3 3v9H4ZM9 2v3h3M6.5 8.5h3M6.5 11h3",
    info: "Configuration and where it is kept.",
    name: "Config",
    shape: "box",
    tone: "green",
  },
  {
    icon: "M1.5 8h3L6 4l3 8 1.5-4h4",
    info: "A health or readiness check.",
    name: "Probe",
    shape: "pill",
    tone: "grey",
  },
];

/** What kind of value an attribute takes, beyond free text. */
type AttributeKind =
  /** Present or absent, such as `dashed`. */
  | "flag"
  /** The `id` of one or more elements, comma separated. */
  | "ids"
  /** An object written as `{{ key: "value" }}`. */
  | "object"
  /** Ids joined by `>`, with commas to fan out. */
  | "path"
  | "text";

interface AttributeSpec {
  readonly info: string;
  readonly kind: AttributeKind;
  readonly name: string;
  /** The values to choose from, when there are only a few. */
  readonly values?: readonly string[];
}

/** Where an element may be written. */
type ElementRole = "container" | "relationship" | "root" | "thing";

interface ElementSpec {
  readonly attributes: readonly AttributeSpec[];
  readonly info: string;
  readonly name: string;
  readonly role: ElementRole;
}

const text = (name: string, info: string): AttributeSpec => ({
  info,
  kind: "text",
  name,
});

const tone: AttributeSpec = {
  info: "The colour.",
  kind: "text",
  name: "tone",
  values: TONES,
};

const dashed: AttributeSpec = {
  info: "Draws the arrow dashed.",
  kind: "flag",
  name: "dashed",
};

const id = text("id", "The name arrows use to point here.");

/** The attributes any thing or container takes. */
const details: readonly AttributeSpec[] = [
  text("detail", "The small line under the label."),
  text("team", "A badge naming who owns it."),
  text("cost", "A badge with what it costs."),
  text("tech", "A badge with what it is built with."),
  {
    info: "A lifecycle badge. `planned` also dashes the outline.",
    kind: "text",
    name: "status",
    values: STATUSES,
  },
  {
    info: "Extra rows for the detail dialog.",
    kind: "object",
    name: "facts",
  },
];

const thingAttributes: readonly AttributeSpec[] = [
  id,
  text("label", "The name shown in the box."),
  ...details,
  tone,
  { info: "The outline.", kind: "text", name: "shape", values: SHAPES },
  text("code", "Source code, shown in the hover card and the dialog."),
];

const ELEMENTS: readonly ElementSpec[] = [
  {
    attributes: [
      text("title", "The heading over the diagram."),
      text("summary", "A sentence or two under the title."),
      {
        info: 'What each colour means, as `{{ blue: "Compute" }}`.',
        kind: "object",
        name: "legend",
      },
      {
        info: "Which way the layers run.",
        kind: "text",
        name: "direction",
        values: DIRECTIONS,
      },
    ],
    info: "A diagram. Source order is canvas order; layout is automatic.",
    name: "Diagram",
    role: "root",
  },
  {
    attributes: [
      id,
      text("label", "The name in the corner."),
      text("kind", "A tag before the label, such as `VPC` or `Repo`."),
      ...details,
    ],
    info: "One thing that ships or runs as a unit: a task, a VPC, a repo.",
    name: "Boundary",
    role: "container",
  },
  {
    attributes: [
      id,
      text("label", "The name in the corner."),
      tone,
      ...details,
    ],
    info: "Things that belong together. Its tone colours what is inside.",
    name: "Zone",
    role: "container",
  },
  {
    attributes: [],
    info: "Folds its children so each contains the next.",
    name: "Nest",
    role: "container",
  },
  {
    attributes: [
      { info: "Where the arrow starts.", kind: "ids", name: "from" },
      { info: "Where the arrow ends.", kind: "ids", name: "to" },
      text("label", "Text on the arrow."),
      tone,
      dashed,
    ],
    info: "One arrow between two elements.",
    name: "Edge",
    role: "relationship",
  },
  {
    attributes: [
      {
        info: "Ids joined by `>`; commas fan out: `a > b, c`.",
        kind: "path",
        name: "path",
      },
      tone,
      dashed,
    ],
    info: "A chain of arrows written as text.",
    name: "Flow",
    role: "relationship",
  },
  ...KINDS.map((kind): ElementSpec => ({
    attributes: thingAttributes,
    info: kind.info,
    name: kind.name,
    role: "thing",
  })),
];

const kindsByKey = new Map(
  KINDS.map((kind) => [kind.name.toLowerCase(), kind]),
);

/** The kind named `key` (its element name in lower case), if there is one. */
const kindOf = (key: string): KindSpec | undefined => kindsByKey.get(key);

const isTone = (value: unknown): value is Tone =>
  TONES.some((known) => known === value);

const isShape = (value: unknown): value is Shape =>
  SHAPES.some((known) => known === value);

export {
  DIRECTIONS,
  ELEMENTS,
  isShape,
  isTone,
  KINDS,
  kindOf,
  SHAPES,
  STATUSES,
  TONES,
};
export type {
  AttributeKind,
  AttributeSpec,
  Direction,
  ElementRole,
  ElementSpec,
  KindSpec,
  Shape,
  Tone,
};
