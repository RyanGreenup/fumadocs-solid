import type { Descriptor, DescriptorType } from "../src/index";

type Props = Readonly<Record<string, unknown>>;

const make = (
  type: DescriptorType,
  kind: string,
  props: Props,
): Descriptor => ({ children: [], kind, props, type });

/** A thing of the given kind (`service`, `database`, ...). */
const thing = (kind: string, props: Props): Descriptor =>
  make("node", kind, props);

const zone = (props: Props, children: readonly Descriptor[]): Descriptor => ({
  ...make("group", "zone", props),
  children,
});

const boundary = (
  props: Props,
  children: readonly Descriptor[],
): Descriptor => ({ ...make("group", "boundary", props), children });

const nest = (children: readonly Descriptor[]): Descriptor => ({
  ...make("nest", "", {}),
  children,
});

const edge = (props: Props): Descriptor => make("edge", "", props);

const flow = (path: string, props: Props = {}): Descriptor =>
  make("flow", "", { ...props, path });

const diagram = (
  props: Props,
  children: readonly Descriptor[],
): Descriptor => ({ ...make("diagram", "", props), children });

const publicSubnet = zone({ label: "Public subnet" }, [
  thing("gateway", { id: "alb", label: "Load balancer" }),
]);

const privateSubnet = zone({ label: "Private subnet", tone: "violet" }, [
  thing("service", {
    code: "fn handle() {\n    orders.insert();\n}",
    cost: "$640/mo",
    facts: { Replicas: 3 },
    id: "api",
    label: "api",
    team: "Checkout",
  }),
  thing("worker", { id: "worker", label: "worker" }),
]);

const dataSubnet = zone({ label: "Data subnet" }, [
  thing("database", { id: "orders", label: "orders" }),
  thing("queue", { id: "jobs", label: "jobs" }),
]);

const network = boundary(
  { detail: "private network", kind: "VPC", label: "main" },
  [publicSubnet, privateSubnet, dataSubnet],
);

/** A small web shop: a client, a nested region and VPC, and six arrows. */
const SHOP = diagram(
  {
    legend: { blue: "Compute", green: "Data", grey: "Edge and outside" },
    summary: "A small web shop on AWS.",
    title: "shop-prod",
  },
  [
    thing("client", { id: "users", label: "Customers" }),
    nest([boundary({ kind: "Region", label: "ap-southeast-2" }, []), network]),
    thing("external", { id: "stripe", label: "Stripe" }),
    flow("users > alb > api", { tone: "blue" }),
    edge({ from: "api", label: "sql", to: "orders" }),
    edge({ from: "api", label: "enqueue", to: "jobs" }),
    edge({ dashed: true, from: "worker", label: "consume", to: "jobs" }),
    edge({ from: "worker", label: "charges", to: "stripe" }),
  ],
);

/**
 * A value as it comes back from JSON: fields that are `undefined` are gone
 */
const viaJson = (value: unknown): unknown =>
  // oxlint-disable-next-line unicorn/prefer-structured-clone -- JSON is the point
  JSON.parse(JSON.stringify(value));

/** The value, or a thrown error if it is missing. */
function required<T>(value: T | null | undefined): T {
  if (value === undefined || value === null) {
    throw new Error("missing value");
  }
  return value;
}

export {
  boundary,
  diagram,
  edge,
  flow,
  nest,
  required,
  SHOP,
  thing,
  viaJson,
  zone,
};
