// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildModel } from "../src/index";
import { mountDiagram } from "../src/view";
import { diagram, flow, required, SHOP, thing } from "./helpers";

vi.setConfig({ testTimeout: 20_000 });

/** Long enough for the layout engine to load and run on a busy machine. */
const WAIT = { timeout: 15_000 };

const model = buildModel(SHOP);

/** Things are 120 by 50, container headers 90 by 20. */
const measure = (box: HTMLElement): { height: number; width: number } =>
  box.classList.contains("dg-node")
    ? { height: 50, width: 120 }
    : { height: 20, width: 90 };

const mount = async (): Promise<{ dispose: () => void; host: HTMLElement }> => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = mountDiagram(host, model, { measure });
  await vi.waitFor(() => {
    expect(host.querySelector(".dg-arrows")).not.toBeNull();
  }, WAIT);
  return { dispose, host };
};

const boxOf = (host: HTMLElement, label: string): HTMLElement =>
  required(
    [...host.querySelectorAll<HTMLElement>(".dg-node")].find(
      (box) => box.querySelector(".dg-label")?.textContent === label,
    ),
  );

describe("mountDiagram", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("shows the title and legend before the layout is ready", () => {
    const host = document.createElement("div");
    mountDiagram(host, model, { measure });

    expect(host.querySelector(".dg-title")?.textContent).toBe("shop-prod");
    expect(host.querySelectorAll(".dg-legend span")).toHaveLength(3);
    expect(host.querySelector(".dg-canvas")?.classList).toContain("dg-pre");
  });

  it("places the boxes", async () => {
    const { host } = await mount();

    expect(host.querySelectorAll(".dg-node")).toHaveLength(7);
    expect(host.querySelectorAll(".dg-group")).toHaveLength(5);
    expect(boxOf(host, "api").style.left).toMatch(/^\d+(?:\.\d+)?px$/u);
    expect(host.querySelector(".dg-canvas")?.classList).not.toContain("dg-pre");
  });

  it("draws an arrow per edge, and a label where one is written", async () => {
    const { host } = await mount();

    expect(host.querySelectorAll("path.dg-edge")).toHaveLength(6);
    expect(host.querySelectorAll("polygon.dg-tip")).toHaveLength(6);
    expect(host.querySelectorAll(".dg-edge-label")).toHaveLength(4);
    expect(host.querySelectorAll("path.dg-dashed")).toHaveLength(1);
  });

  it("nests a thing inside its zone, and tones it", async () => {
    const { host } = await mount();
    const api = boxOf(host, "api");

    expect(api.dataset["tone"]).toBe("violet");
    expect(api.parentElement?.classList).toContain("dg-zone");
    expect(api.querySelector(".dg-cost")?.textContent).toBe("$640/mo");
  });

  it("lights the focused thing and dims what it does not talk to", async () => {
    const { host } = await mount();
    boxOf(host, "api").dispatchEvent(new FocusEvent("focus"));

    expect(boxOf(host, "api").classList).toContain("dg-on");
    expect(boxOf(host, "orders").classList).not.toContain("dg-dim");
    expect(boxOf(host, "Stripe").classList).toContain("dg-dim");
    expect(host.querySelectorAll("path.dg-edge.dg-on")).toHaveLength(3);

    boxOf(host, "api").dispatchEvent(new FocusEvent("blur"));

    expect(host.querySelectorAll(".dg-dim")).toHaveLength(0);
  });

  it("opens the detail dialog with the connections", async () => {
    const { host } = await mount();
    boxOf(host, "api").click();
    const dialog = required(host.querySelector("dialog"));

    expect(dialog.hasAttribute("open")).toBe(true);
    expect(dialog.querySelector("h2")?.textContent).toBe("api");
    expect(
      [...dialog.querySelectorAll("h3")].map((title) => title.textContent),
    ).toStrictEqual(["Receives from", "Sends to"]);
    expect(dialog.querySelector("dt")?.textContent).toBe("Replicas");

    required(
      [...dialog.querySelectorAll<HTMLElement>(".dg-link")].find((link) =>
        link.textContent.startsWith("orders"),
      ),
    ).click();

    expect(dialog.querySelector("h2")?.textContent).toBe("orders");
  });

  it("shows a thing's code in its hover card and dialog", async () => {
    const { host } = await mount();
    const hover = new MouseEvent("pointerenter");
    Object.defineProperty(hover, "pointerType", { value: "mouse" });
    boxOf(host, "api").dispatchEvent(hover);
    const card = required(host.querySelector<HTMLElement>(".dg-peek"));

    expect(card.classList).toContain("dg-peek-wide");
    expect(card.querySelector("pre code")?.textContent).toBe(
      "fn handle() {\n    orders.insert();\n}",
    );

    boxOf(host, "api").click();

    expect(
      host.querySelector("dialog .dg-sheet-code code")?.textContent,
    ).toContain("orders.insert();");
  });

  it("leaves a click alone when details are off", () => {
    const host = document.createElement("div");
    mountDiagram(host, model, { details: false, measure });
    boxOf(host, "api").click();

    expect(host.querySelector("dialog")?.hasAttribute("open")).toBe(false);
  });

  it("shows the model's warnings", () => {
    const host = document.createElement("div");
    const broken = diagram({}, [thing("service", { id: "a" }), flow("a > b")]);
    mountDiagram(host, buildModel(broken), { measure });

    expect(host.querySelector(".dg-warning")?.textContent).toBe(
      'No element has the id "b" (a > b).',
    );
  });

  it("reports a layout that fails", async () => {
    const host = document.createElement("div");
    mountDiagram(host, model, {
      engine: async () => {
        await Promise.resolve();
        throw new Error("no engine");
      },
      measure,
    });

    await vi.waitFor(() => {
      expect(host.querySelector(".dg-warning")?.textContent).toBe(
        "The diagram could not be laid out: no engine",
      );
    }, WAIT);
  });

  it("removes the figure when disposed", async () => {
    const { dispose, host } = await mount();
    dispose();

    expect(host.children).toHaveLength(0);
  });
});
