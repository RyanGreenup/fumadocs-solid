import { isDiagramModel } from "./model";
import { mountDiagram } from "./view";

/*
 * The script of a page that holds server-rendered diagrams. Each one is an
 * element marked `data-diagram` with its model beside it as JSON (see
 * `solid.ts`); this draws the diagram in place of the outline.
 */

function mountAll(): void {
  for (const host of document.querySelectorAll<HTMLElement>("[data-diagram]")) {
    const json = host.querySelector('script[type="application/json"]');
    try {
      const model: unknown = JSON.parse(json?.textContent ?? "");
      if (isDiagramModel(model)) {
        mountDiagram(host, model);
      }
    } catch {
      // The outline the server rendered stays in place.
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountAll);
} else {
  mountAll();
}
