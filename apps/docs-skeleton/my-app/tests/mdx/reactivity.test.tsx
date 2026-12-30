import type { DiagnosticsArtifact } from "@solidjs/diagnostics";
import type { JSX } from "@solidjs/web";
import type { UIMessage } from "ai";
import type { Mock } from "vitest";

import {
  captureArtifact,
  expectNoDiagnostics,
  expectNoSilentHolds,
} from "@solidjs/diagnostics";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";

import type { AIChatOptions } from "@/components/ai/chat";

import { AIChatMessages, AIChatProvider } from "@/components/ai/chat";
import { SearchChatState } from "@/components/ai/search-state";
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

import { mount } from "./mount";

/** HOT_SCOPE_TIME measures wall-clock time, so a busy machine alone can trip it. */
function expectQuiet(artifact: DiagnosticsArtifact): void {
  expectNoDiagnostics(artifact, { allow: ["HOT_SCOPE_TIME"] });
}

/** An element that counts how often it is built. */
function counter(): { built: Mock<() => void>; Probe: () => JSX.Element } {
  const built = vi.fn<() => void>();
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

describe("reactivity", () => {
  it.each(quiet)(
    "%s mounts without diagnostics",
    { timeout: 15_000 },
    async (name, body) => {
      const { artifact } = await captureArtifact(() => mount(body), {
        scenario: `mount ${name}`,
      });

      expect(() => {
        expectQuiet(artifact);
      }).not.toThrow();
    },
  );

  it(
    "a chat part keeps its state when the answer finishes",
    { timeout: 15_000 },
    async () => {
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
        setMessages: vi.fn<AIChatOptions["chat"]["setMessages"]>(),
        sendMessage: vi.fn<AIChatOptions["chat"]["sendMessage"]>(),
        regenerate: vi.fn<AIChatOptions["chat"]["regenerate"]>(),
        stop: vi.fn<AIChatOptions["chat"]["stop"]>(),
      };
      const { built, Probe } = counter();
      const host = mount(() => (
        <AIChatProvider
          chat={chat}
          toMessage={(text) => ({ text })}
          renderPart={(_part, live) => (
            <>
              <Probe />
              <i>{`live: ${live()}`}</i>
            </>
          )}
        >
          <AIChatMessages />
        </AIChatProvider>
      ));
      const before = host.querySelector("b");

      expect(before).not.toBeNull();
      expect(host.querySelector("i")?.textContent).toBe("live: true");

      const { artifact } = await captureArtifact(
        () => {
          setStatus("ready");
        },
        { scenario: "chat answer finishes" },
      );
      expectQuiet(artifact);
      expectNoSilentHolds(artifact);

      expect(host.querySelector("i")?.textContent).toBe("live: false");
      expect(host.querySelector("b")).toBe(before);
      expect(built).toHaveBeenCalledOnce();
    },
  );

  it(
    "the chat state copies a message that the SDK asks it to",
    { timeout: 15_000 },
    () => {
      const state = new SearchChatState();
      const message = { id: "q", parts: [] };

      expect(state.snapshot(message)).toStrictEqual(message);
      expect(state.snapshot(message)).not.toBe(message);
    },
  );

  it("a link button follows its href", { timeout: 15_000 }, async () => {
    const [href, setHref] = createSignal("#one");
    mount(() => <Button href={href()}>Go</Button>);
    setHref("#two");
    flush();

    await expect
      .element(page.getByRole("link", { name: "Go" }))
      .toHaveAttribute("href", "#two");
  });

  it("a menu link follows its href", { timeout: 15_000 }, async () => {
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

  it("equal choices keep their elements", { timeout: 15_000 }, async () => {
    const [items, setItems] = createSignal(["npm", "pnpm"]);
    const host = mount(() => (
      <>
        <SegmentGroup label="Tool" items={items()} />
        <Select label="Framework" items={items()} />
      </>
    ));
    await page.getByRole("combobox", { name: "Framework" }).click();
    const choices = (): Element[] => [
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

    expect(after.map((element, i) => element === before[i])).toStrictEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  it("a mermaid diagram follows its chart", { timeout: 20_000 }, async () => {
    const [chart, setChart] = createSignal("graph LR\n  A[First]");
    const host = mount(() => <mermaidComponents.Mermaid chart={chart()} />);
    const drawing = (): string | null | undefined =>
      host.querySelector("svg")?.textContent;
    await vi.waitFor(() => {
      expect(drawing()).toContain("First");
    }, 10_000);
    setChart("graph LR\n  A[Second]");
    flush();
    await vi.waitFor(() => {
      expect(drawing()).toContain("Second");
    }, 5000);
  });

  it.each(slots)("%s is built once", { timeout: 15_000 }, (_name, body) => {
    const { built, Probe } = counter();
    mount(() => body(Probe));

    expect(built).toHaveBeenCalledOnce();
  });
});
