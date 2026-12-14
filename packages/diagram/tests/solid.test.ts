import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import type { DiagramComponent } from "../src/solid";

import { buildModel, isDiagramModel } from "../src/index";
import { diagramComponents } from "../src/solid";
import { diagram, flow, required, thing, viaJson, zone } from "./helpers";

vi.setConfig({ testTimeout: 5000 });

const component = (name: string): DiagramComponent =>
  required(diagramComponents[name]);

/** The model in the JSON a rendered diagram carries. */
const modelIn = (html: string): unknown =>
  JSON.parse(
    required(
      /<script type="application\/json">(?<json>.*?)<\/script>/su.exec(html)
        ?.groups?.["json"],
    ),
  );

/** `<Diagram title="x"><Zone><Service/></Zone><Cache/><Flow/></Diagram>` */
const render = (): string =>
  renderToString(() =>
    component("Diagram")({
      get children() {
        return [
          "\n",
          component("Zone")({
            get children() {
              return component("Service")({
                children: { t: "<p>Takes <b>orders</b>.</p>" },
                id: "api",
                label: "api </script>",
              });
            },
            label: "Private",
            tone: "violet",
          }),
          component("Cache")({ id: "cache" }),
          component("Flow")({ path: "api > cache" }),
        ];
      },
      title: "x <y>",
    }),
  );

describe("the Solid components", () => {
  it("render the model the same descriptors build", () => {
    const service = {
      ...thing("service", { id: "api", label: "api </script>" }),
      body: { html: "<p>Takes <b>orders</b>.</p>" },
    };
    const expected = buildModel(
      diagram({ title: "x <y>" }, [
        zone({ label: "Private", tone: "violet" }, [service]),
        thing("cache", { id: "cache" }),
        flow("api > cache"),
      ]),
    );
    const model = modelIn(render());

    expect(isDiagramModel(model)).toBe(true);
    expect(model).toStrictEqual(viaJson(expected));
  });

  it("escape text in the outline and in the JSON", () => {
    const html = render();

    expect(html).toContain('<p class="dg-title">x &lt;y&gt;</p>');
    expect(html).toContain("<b>api &lt;/script&gt;</b> (service)");
    // One script element: the label cannot close it early.
    expect(html.match(/<\/script>/gu)).toHaveLength(1);
  });

  it("mark the element for the page script", () => {
    expect(render()).toMatch(
      /^<div data-diagram><figure class="dg-figure not-content">/u,
    );
  });

  it("offer every element of the language", () => {
    expect(Object.keys(diagramComponents)).toHaveLength(22);
  });
});
