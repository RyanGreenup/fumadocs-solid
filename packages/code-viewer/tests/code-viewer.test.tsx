import type { JSX } from "@solidjs/web";

import { cleanup, render } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { CodeViewerProps, ScaffoldFile } from "../src";

import { CodeViewer } from "../src";

vi.setConfig({ testTimeout: 10_000 });

const FILES: ScaffoldFile[] = [
  { path: "README.md", content: "# readme\n" },
  { path: "src/index.ts", content: "export {};\n", language: "typescript" },
  {
    path: "src/lib/add.ts",
    content: "one\ntwo\n",
    guide: () => "Adds numbers.",
  },
];

const Viewer = (props: Partial<CodeViewerProps>): JSX.Element => (
  <div style={{ width: "900px" }}>
    <CodeViewer files={FILES} {...props} />
  </div>
);

const all = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];

const rows = (): string[] =>
  all('[data-slot="tree-label"]').map((row) => row.textContent.trim());

const row = (name: string): HTMLElement => {
  const found = all('[data-slot="tree-label"]').find(
    (label) => label.textContent.trim() === name,
  );
  if (found === undefined) {
    throw new Error(`No row named ${name}`);
  }
  return found;
};

const button = (name: string): HTMLElement => {
  const found = all("button").find(
    (candidate) => candidate.textContent.trim() === name,
  );
  if (found === undefined) {
    throw new Error(`No button named ${name}`);
  }
  return found;
};

/** The guide pane of a viewer showing the file with notes. */
const guide = (): HTMLElement | undefined =>
  // The last match: the code pane around the guide holds the text too.
  all('[data-slot="resizable-panel"]').findLast((panel) =>
    panel.textContent.includes("Adds numbers."),
  );

const source = (): string => all("code").at(-1)?.textContent ?? "";

describe("codeViewer", () => {
  afterEach(() => {
    cleanup();
  });

  it("lists directories before files, all expanded", () => {
    render(() => <Viewer />);

    expect(rows()).toStrictEqual([
      "src",
      "lib",
      "add.ts",
      "index.ts",
      "README.md",
    ]);
  });

  it("shows the first file, then the file that is pressed", async () => {
    render(() => <Viewer />);

    expect(source()).toBe("# readme\n");

    await userEvent.click(row("index.ts"));

    expect(source()).toBe("export {};\n");
    expect(document.body.textContent).toContain("typescript");
  });

  it("keeps the current file when a directory is pressed", async () => {
    render(() => <Viewer initialPath="src/index.ts" />);
    await userEvent.click(row("src"));

    expect(source()).toBe("export {};\n");
    expect(rows()).toStrictEqual(["src", "README.md"]);
  });

  it("draws the source with renderCode", () => {
    render(() => (
      <Viewer
        renderCode={(file) => (
          <pre>
            <code>{file.content.toUpperCase()}</code>
          </pre>
        )}
      />
    ));

    expect(source()).toBe("# README\n");
  });

  it("previews the row the keyboard is on in follow mode", async () => {
    render(() => <Viewer followToggle initialPath="src/lib/add.ts" />);
    await userEvent.click(row("add.ts"));
    await userEvent.keyboard("{ArrowDown}");

    expect(source()).toBe("one\ntwo\n");

    await userEvent.click(button("Follow"));
    await userEvent.click(row("add.ts"));
    await userEvent.keyboard("{ArrowDown}");

    expect(source()).toBe("export {};\n");
  });

  it("closes and reopens the guide", async () => {
    render(() => <Viewer initialPath="src/lib/add.ts" />);

    expect(guide()?.dataset["collapsed"]).toBeUndefined();

    await userEvent.click(button("Guide"));

    expect(guide()?.dataset["collapsed"]).toBe("");

    await userEvent.click(button("Guide"));

    expect(guide()?.dataset["collapsed"]).toBeUndefined();
  });

  it("starts with the guide closed", () => {
    render(() => (
      <Viewer initialPath="src/lib/add.ts" defaultGuideOpen={false} />
    ));

    expect(button("Guide").getAttribute("aria-pressed")).toBe("false");
  });

  it("moves into fullscreen and back, keeping the file", async () => {
    render(() => <Viewer />);
    await userEvent.click(row("index.ts"));
    await userEvent.click(button("Expand"));

    expect(document.body.textContent).toContain("Shown fullscreen.");
    expect(source()).toBe("export {};\n");

    await userEvent.keyboard("{Escape}");

    expect(document.body.textContent).not.toContain("Shown fullscreen.");
    expect(source()).toBe("export {};\n");
  });

  it("opens fullscreen with its shortcut only in the focused viewer", async () => {
    render(() => (
      <>
        <Viewer label="One" />
        <Viewer label="Two" />
      </>
    ));
    await userEvent.click(row("README.md"));
    await userEvent.keyboard("{Control>}{Shift>}m{/Shift}{/Control}");

    expect(all("dialog[open], [role=dialog]")).toHaveLength(1);
    expect(document.body.textContent).toContain("Shown fullscreen.");

    // The same keys leave it: the shortcut keeps running over the modal.
    await userEvent.click(row("README.md"));
    await userEvent.keyboard("{Control>}{Shift>}m{/Shift}{/Control}");

    expect(document.body.textContent).not.toContain("Shown fullscreen.");
  });

  it("moves focus to the next viewer once per press of the focus shortcut", async () => {
    render(() => (
      <>
        <Viewer label="One" height={120} />
        <Viewer label="Two" height={120} />
        <Viewer label="Three" height={120} />
      </>
    ));
    const viewers = all("[data-code-viewer-focus-hotkey]");
    const focused = (): number =>
      viewers.findIndex((viewer) => viewer.contains(document.activeElement));

    await userEvent.keyboard("{Control>}{Shift>}.{/Shift}{/Control}");

    expect(focused()).toBe(0);

    await userEvent.keyboard("{Control>}{Shift>}.{/Shift}{/Control}");

    expect(focused()).toBe(1);
  });
});
