import { render } from "@solidjs/web";
import { createAgent } from "@ui-sdk/solid/agent";
import { flush } from "solid-js";
import { expect, test } from "vitest";

import { Tab, Tabs } from "./tabs";

test("selecting a tab by label synchronizes groups with different item orders", async () => {
  const agent = createAgent();
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <>
        <Tabs label="Install" groupId="package-manager" items={["npm", "pnpm"]}>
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
    const panels = () =>
      Array.from(
        host.querySelectorAll('[role="tabpanel"]:not([hidden])'),
        (panel) => panel.textContent,
      );
    expect(panels()).toEqual(["npm install", "npm run dev"]);
    const tabs = agent
      .snapshot()
      .filter((item) => item.component === "tabs" && !item.offPage);
    expect(tabs.map((tab) => tab.label)).toEqual(["Install", "Start"]);
    const item = tabs[0]!.items!.find((choice) => choice.label === "pnpm")!;
    const result = await agent.act({
      steps: [{ ref: "Install", action: "setValue", args: [item.label] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    flush();
    expect(panels()).toEqual(["pnpm install", "pnpm dev"]);
  } finally {
    dispose();
    host.remove();
    sessionStorage.removeItem("package-manager");
  }
});
