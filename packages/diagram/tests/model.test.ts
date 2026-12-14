import { describe, expect, it, vi } from "vitest";

import { buildModel, flatten, isDiagramModel } from "../src/index";
import {
  diagram,
  edge,
  flow,
  required,
  SHOP,
  thing,
  viaJson,
  zone,
} from "./helpers";

vi.setConfig({ testTimeout: 5000 });

describe("buildModel", () => {
  const model = buildModel(SHOP);
  const items = new Map(flatten(model.items).map((item) => [item.id, item]));

  it("reads the title, summary and legend", () => {
    expect(model.title).toBe("shop-prod");
    expect(model.summary).toBe("A small web shop on AWS.");
    expect(model.legend).toStrictEqual([
      { text: "Compute", tone: "blue" },
      { text: "Data", tone: "green" },
      { text: "Edge and outside", tone: "grey" },
    ]);
    expect(model.warnings).toStrictEqual([]);
  });

  it("folds a Nest so each container holds the next", () => {
    const region = required(model.items[1]);

    expect(region).toMatchObject({ label: "ap-southeast-2", tag: "Region" });
    expect(region.children.map((child) => child.label)).toStrictEqual(["main"]);
    expect(
      required(region.children[0]).children.map((child) => child.label),
    ).toStrictEqual(["Public subnet", "Private subnet", "Data subnet"]);
  });

  it("colours a thing by its zone, else by its kind", () => {
    expect(items.get("api")?.tone).toBe("violet");
    expect(items.get("orders")?.tone).toBe("green");
    expect(items.get("users")?.tone).toBe("grey");
  });

  it("takes the shape and icon from the kind", () => {
    expect(items.get("users")).toMatchObject({ icon: "client", shape: "pill" });
    expect(items.get("api")).toMatchObject({ icon: "service", shape: "box" });
  });

  it("keeps badges and facts as text", () => {
    expect(items.get("api")).toMatchObject({
      cost: "$640/mo",
      facts: [["Replicas", "3"]],
      team: "Checkout",
    });
  });

  it("keeps code as written, line breaks and indents included", () => {
    expect(items.get("api")?.code).toBe(
      "fn handle() {\n    orders.insert();\n}",
    );
    expect(items.get("worker")?.code).toBeUndefined();
  });

  it("turns a Flow into one arrow per step", () => {
    expect(model.edges.slice(0, 2)).toStrictEqual([
      {
        dashed: false,
        from: "users",
        label: undefined,
        to: "alb",
        tone: "blue",
      },
      { dashed: false, from: "alb", label: undefined, to: "api", tone: "blue" },
    ]);
    expect(model.edges).toHaveLength(6);
    expect(model.edges[4]).toMatchObject({ dashed: true, label: "consume" });
  });

  it("survives a trip through JSON", () => {
    const copy = viaJson(model);

    expect(isDiagramModel(copy)).toBe(true);
    expect(isDiagramModel({ items: [{ id: 1 }] })).toBe(false);
  });
});

describe("buildModel with mistakes and shorthands", () => {
  it("fans a Flow out over commas", () => {
    const model = buildModel(
      diagram({}, [
        thing("service", { id: "a" }),
        thing("service", { id: "b" }),
        thing("service", { id: "c" }),
        flow("a > b, c"),
        edge({ from: "b, c", to: "a" }),
      ]),
    );

    expect(model.edges.map((each) => `${each.from}>${each.to}`)).toStrictEqual([
      "a>b",
      "a>c",
      "b>a",
      "c>a",
    ]);
  });

  it("makes up ids, in source order, and labels a thing by its id", () => {
    const inner = zone({}, [thing("service", {})]);
    const model = buildModel(diagram({}, [inner, thing("cache", {})]));

    expect(flatten(model.items).map((item) => item.id)).toStrictEqual([
      "group-1",
      "node-2",
      "node-3",
    ]);
    expect(flatten(model.items)[1]?.label).toBe("node-2");
  });

  it("reports an arrow to an id that is not there, and leaves it out", () => {
    const model = buildModel(
      diagram({}, [thing("service", { id: "a" }), flow("a > missing")]),
    );

    expect(model.edges).toStrictEqual([]);
    expect(model.warnings).toStrictEqual([
      'No element has the id "missing" (a > missing).',
    ]);
  });

  it("reports an id used twice, and still draws both", () => {
    const model = buildModel(
      diagram({}, [thing("service", { id: "a" }), thing("cache", { id: "a" })]),
    );

    expect(model.items).toHaveLength(2);
    expect(model.warnings).toStrictEqual(['Two elements have the id "a".']);
  });

  it("reads the direction", () => {
    expect(buildModel(diagram({ direction: "right" }, [])).direction).toBe(
      "right",
    );
    expect(buildModel(diagram({ direction: "up" }, [])).direction).toBe("down");
  });
});
