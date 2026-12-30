import { render } from "@solidjs/web";
import { createAgent } from "@ui-sdk/solid/agent";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";

import { present } from "@/utils/present";

import { Tab, Tabs } from "./tabs";

function visiblePanels(host: HTMLElement): string[] {
  return Array.from(
    host.querySelectorAll('[role="tabpanel"]:not([hidden])'),
    (panel) => panel.textContent,
  );
}

function visibleTabs(
  agent: ReturnType<typeof createAgent>,
): ReturnType<ReturnType<typeof createAgent>["snapshot"]> {
  return agent
    .snapshot()
    .filter((item) => item.component === "tabs" && item.offPage !== true);
}

describe("tabs", () => {
  it(
    "selecting a tab by label synchronizes groups with different item orders",
    { timeout: 5000 },
    async () => {
      const agent = createAgent();
      const host = document.createElement("div");
      document.body.append(host);
      const dispose = render(
        () => (
          <>
            <Tabs
              label="Install"
              groupId="package-manager"
              items={["npm", "pnpm"]}
            >
              <Tab>npm install</Tab>
              <Tab>pnpm install</Tab>
            </Tabs>
            <Tabs
              label="Start"
              groupId="package-manager"
              items={["pnpm", "npm"]}
              defaultIndex={1}
            >
              <Tab>pnpm dev</Tab>
              <Tab>npm run dev</Tab>
            </Tabs>
          </>
        ),
        host,
      );
      try {
        flush();

        expect(visiblePanels(host)).toStrictEqual([
          "npm install",
          "npm run dev",
        ]);

        const tabs = visibleTabs(agent);

        expect(tabs.map((tab) => tab.label)).toStrictEqual([
          "Install",
          "Start",
        ]);

        const item = present(
          tabs[0].items?.find((choice) => choice.label === "pnpm"),
          "pnpm tab",
        );
        const result = await agent.act({
          steps: [{ ref: "Install", action: "setValue", args: [item.label] }],
        });

        expect(result).toMatchObject({ ok: true });

        flush();

        expect(visiblePanels(host)).toStrictEqual(["pnpm install", "pnpm dev"]);
      } finally {
        dispose();
        host.remove();
        sessionStorage.removeItem("package-manager");
      }
    },
  );
});
