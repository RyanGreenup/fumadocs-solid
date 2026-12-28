import type { UIMessage } from "ai";

import {
  captureArtifact,
  expectNoDiagnostics,
  expectNoSilentHolds,
  type DiagnosticsArtifact,
} from "@solidjs/diagnostics";
import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";

import {
  AIChatMessages,
  type AIChatOptions,
  AIChatProvider,
} from "@/components/ai/chat";
import { Carousel, Slide } from "@/components/carousel";
import { Badge, Button, Separator } from "@/components/kit/basics";
import {
  Checkbox,
  Input,
  InputGroup,
  NumberInput,
  SegmentGroup,
  Select,
} from "@/components/kit/form";
import { Dialog, Menu, MenuItem, Popover } from "@/components/kit/overlays";
import { mermaidComponents } from "@/components/mermaid";
import { Timeline, TimelineStep } from "@/components/timeline";
import "@/styles/app.css";

/** HOT_SCOPE_TIME measures wall-clock time, so a busy machine alone can trip it. */
function expectQuiet(artifact: DiagnosticsArtifact) {
  expectNoDiagnostics(artifact, { allow: ["HOT_SCOPE_TIME"] });
}

function mount(body: () => JSX.Element) {
  const host = document.createElement("div");
  host.style.width = "640px";
  document.body.append(host);
  let dispose: VoidFunction | undefined;
  onTestFinished(() => {
    dispose?.();
    host.remove();
  });
  dispose = render(body, host);
  flush();
  return host;
}

/** An element that counts how often it is built. */
function counter() {
  const built = vi.fn();
  function Probe(): JSX.Element {
    built();
    return <b>probe</b>;
  }
  return { built, Probe };
}

const quiet: [name: string, body: () => JSX.Element][] = [
  ["button", () => <Button>Save</Button>],
  ["link button", () => <Button href="#start">Start</Button>],
  ["badge", () => <Badge>Stable</Badge>],
  ["separator", () => <Separator />],
  ["checkbox", () => <Checkbox label="Beta" />],
  ["input", () => <Input label="Email" description="Work email" />],
  ["input group", () => <InputGroup label="Site" start="https://" clearable />],
  ["number input", () => <NumberInput label="Replicas" defaultValue={3} />],
  ["select", () => <Select label="Framework" items={["Solid", "Vue"]} />],
  ["segments", () => <SegmentGroup label="Tool" items={["npm", "pnpm"]} />],
  [
    "dialog",
    () => (
      <Dialog trigger="Open" title="Changelog">
        Text
      </Dialog>
    ),
  ],
  ["popover", () => <Popover trigger="Browsers">Recent ones.</Popover>],
  [
    "menu",
    () => (
      <Menu trigger="Resources">
        <MenuItem href="#badge">Badge</MenuItem>
      </Menu>
    ),
  ],
  [
    "timeline",
    () => (
      <Timeline>
        <TimelineStep title="Run `pnpm i`" time="1 min">
          Body
        </TimelineStep>
      </Timeline>
    ),
  ],
  [
    "carousel",
    () => (
      <Carousel>
        <Slide caption="First">One</Slide>
        <Slide>Two</Slide>
      </Carousel>
    ),
  ],
];

test.each(quiet)("%s mounts without diagnostics", async (name, body) => {
  const { artifact } = await captureArtifact(() => mount(body), {
    scenario: `mount ${name}`,
  });
  expectQuiet(artifact);
});

test("a chat part keeps its state when the answer finishes", async () => {
  const [status, setStatus] =
    createSignal<AIChatOptions["chat"]["status"]>("streaming");
  const messages: UIMessage[] = [
    { id: "q", role: "user", parts: [{ type: "text", text: "Hi" }] },
    { id: "a", role: "assistant", parts: [{ type: "step-start" }] },
  ];
  const chat: AIChatOptions["chat"] = {
    get status() {
      return status();
    },
    error: undefined,
    messages,
    setMessages() {},
    async sendMessage() {},
    async regenerate() {},
    async stop() {},
  };
  const { built, Probe } = counter();
  const host = mount(() => (
    <AIChatProvider
      chat={chat}
      renderPart={(_part, live) => (
        <>
          <Probe />
          <i>{live() ? "live" : "done"}</i>
        </>
      )}
    >
      <AIChatMessages />
    </AIChatProvider>
  ));
  const before = host.querySelector("b");
  expect(before).not.toBeNull();
  expect(host.querySelector("i")?.textContent).toBe("live");

  const { artifact } = await captureArtifact(
    () => {
      setStatus("ready");
    },
    { scenario: "chat answer finishes" },
  );
  expectQuiet(artifact);
  expectNoSilentHolds(artifact);
  expect(host.querySelector("i")?.textContent).toBe("done");
  expect(host.querySelector("b")).toBe(before);
  expect(built).toHaveBeenCalledTimes(1);
});

test("a link button follows its href", async () => {
  const [href, setHref] = createSignal("#one");
  mount(() => <Button href={href()}>Go</Button>);
  setHref("#two");
  flush();
  await expect
    .element(page.getByRole("link", { name: "Go" }))
    .toHaveAttribute("href", "#two");
});

test("a menu link follows its href", async () => {
  const [href, setHref] = createSignal("#one");
  mount(() => (
    <Menu trigger="Resources">
      <MenuItem href={href()}>Badge</MenuItem>
    </Menu>
  ));
  await page.getByRole("button", { name: "Resources" }).click();
  setHref("#two");
  flush();
  await expect
    .element(page.getByRole("menuitem", { name: "Badge" }))
    .toHaveAttribute("href", "#two");
});

test("equal choices keep their elements", async () => {
  const [items, setItems] = createSignal(["npm", "pnpm"]);
  const host = mount(() => (
    <>
      <SegmentGroup label="Tool" items={items()} />
      <Select label="Framework" items={items()} />
    </>
  ));
  await page.getByRole("combobox", { name: "Framework" }).click();
  const choices = () => [
    ...host.querySelectorAll('[role="radio"]'),
    ...document.querySelectorAll('[role="option"]'),
  ];
  const before = choices();
  expect(before).toHaveLength(4);

  const { artifact } = await captureArtifact(
    () => {
      setItems(["npm", "pnpm"]);
    },
    { scenario: "replace choices with equal ones" },
  );
  expectQuiet(artifact);
  const after = choices();
  expect(after.map((element, i) => element === before[i])).toEqual([
    true,
    true,
    true,
    true,
  ]);
});

test("a mermaid diagram follows its chart", async () => {
  const [chart, setChart] = createSignal("graph LR\n  A[First]");
  const host = mount(() => <mermaidComponents.Mermaid chart={chart()} />);
  const drawing = () => host.querySelector("svg")?.textContent;
  await vi.waitFor(() => expect(drawing()).toContain("First"), 10_000);
  setChart("graph LR\n  A[Second]");
  flush();
  await vi.waitFor(() => expect(drawing()).toContain("Second"), 5_000);
}, 20_000);

const slots: [name: string, body: (Probe: () => JSX.Element) => JSX.Element][] =
  [
    [
      "timeline title",
      (Probe) => (
        <Timeline>
          <TimelineStep title={<Probe />} />
        </Timeline>
      ),
    ],
    [
      "slide caption",
      (Probe) => (
        <Carousel>
          <Slide caption={<Probe />}>One</Slide>
        </Carousel>
      ),
    ],
    [
      "field description",
      (Probe) => <Input label="Email" description={<Probe />} />,
    ],
    ["group start", (Probe) => <InputGroup label="Site" start={<Probe />} />],
    ["group end", (Probe) => <InputGroup label="Site" end={<Probe />} />],
  ];

test.each(slots)("%s is built once", (_name, body) => {
  const { built, Probe } = counter();
  mount(() => body(Probe));
  expect(built).toHaveBeenCalledTimes(1);
});
