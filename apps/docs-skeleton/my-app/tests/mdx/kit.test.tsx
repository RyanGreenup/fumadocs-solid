import { createAgent } from "@ui-sdk/solid/agent";
import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { kitComponents } from "@/components/kit";
import { Badge, Button, Separator } from "@/components/kit/basics";
import {
  Checkbox,
  Input,
  InputGroup,
  NumberInput,
  SegmentGroup,
  Select,
} from "@/components/kit/form";
import {
  Resizable,
  ResizablePanel,
  Resizer,
  ScrollArea,
} from "@/components/kit/layout";
import { Dialog, Menu, MenuItem, Popover } from "@/components/kit/overlays";
import { mdxComponents } from "@/components/mdx";

import { mount } from "./mount";

describe("kit components", () => {
  it("every kit component is registered for MDX", { timeout: 15_000 }, () => {
    expect(mdxComponents).toMatchObject(kitComponents);
  });

  it(
    "a button with an href is a link, and a badge is plain text",
    { timeout: 15_000 },
    async () => {
      const host = mount(() => (
        <p>
          <Button href="#start">Get started</Button>
          <Button disabled>Later</Button>
          <Badge variant="success">Stable</Badge>
        </p>
      ));

      await expect
        .element(page.getByRole("link", { name: "Get started" }))
        .toHaveAttribute("href", "#start");
      await expect
        .element(page.getByRole("button", { name: "Later" }))
        .toBeDisabled();
      expect(host.querySelector("span")?.textContent).toBe("Stable");
    },
  );

  it(
    "a vertical separator stays inside a paragraph",
    { timeout: 15_000 },
    () => {
      const host = mount(() => (
        <>
          <Separator />
          <p>
            Docs <Separator orientation="vertical" /> Blog
          </p>
        </>
      ));
      const [line, inline] = host.querySelectorAll<HTMLElement>(
        "[data-slot=separator]",
      );

      expect(line?.dataset.orientation).toBe("horizontal");
      expect(inline?.tagName).toBe("SPAN");
      expect(inline?.parentElement?.tagName).toBe("P");
    },
  );

  it(
    "text fields are named by their labels and change",
    { timeout: 15_000 },
    async () => {
      mount(() => (
        <>
          <Checkbox label="Join the beta" />
          <Input label="Email" type="email" />
          <InputGroup
            label="Website"
            start="https://"
            clearable
            defaultValue="docs"
          />
        </>
      ));

      const beta = page.getByRole("checkbox", { name: "Join the beta" });
      await beta.click();

      await expect.element(beta).toBeChecked();

      await expect
        .element(page.getByRole("textbox", { name: "Email" }))
        .toBeVisible();

      const website = page.getByRole("textbox", { name: "Website" });

      await expect.element(website).toHaveValue("docs");

      await page.getByRole("button", { name: "Clear Website" }).click();

      await expect.element(website).toHaveValue("");
    },
  );

  it("a number input steps to its maximum", { timeout: 15_000 }, async () => {
    mount(() => <NumberInput label="Replicas" defaultValue={3} max={4} />);
    const increase = page.getByRole("button", { name: "Increase" });
    await increase.click();

    await expect
      .element(page.getByRole("textbox", { name: "Replicas" }))
      .toHaveValue("4");
    await expect.element(increase).toHaveAttribute("aria-disabled", "true");
  });

  it(
    "choices are named by their labels and change",
    { timeout: 15_000 },
    async () => {
      mount(() => (
        <>
          <Select
            label="Framework"
            items={["Solid", "Vue"]}
            defaultValue="Solid"
          />
          <SegmentGroup label="Package manager" items={["npm", "pnpm"]} />
        </>
      ));
      const framework = page.getByRole("combobox", { name: "Framework" });

      await expect.element(framework).toHaveTextContent("Solid");

      await framework.click();
      await page.getByRole("option", { name: "Vue" }).click();

      await expect.element(framework).toHaveTextContent("Vue");

      await expect
        .element(page.getByRole("radio", { name: "npm", exact: true }))
        .toBeChecked();

      const pnpm = page.getByRole("radio", { name: "pnpm" });
      await pnpm.click();

      await expect.element(pnpm).toBeChecked();
    },
  );

  it(
    "a dialog opens named by its title and Escape returns focus",
    { timeout: 15_000 },
    async () => {
      mount(() => (
        <Dialog trigger="Show the changelog" title="Changelog">
          <p>Faster builds.</p>
        </Dialog>
      ));
      const opener = page.getByRole("button", { name: "Show the changelog" });
      await opener.click();

      await expect
        .element(page.getByRole("dialog", { name: "Changelog" }))
        .toBeVisible();

      await userEvent.keyboard("{Escape}");

      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
      await expect.element(opener).toHaveFocus();
    },
  );

  it(
    "a popover without a title is named by its trigger",
    { timeout: 15_000 },
    async () => {
      mount(() => <Popover trigger="Supported browsers">Recent ones.</Popover>);
      await page.getByRole("button", { name: "Supported browsers" }).click();

      await expect
        .element(page.getByRole("dialog", { name: "Supported browsers" }))
        .toHaveTextContent("Recent ones.");
    },
  );

  it("menu items with an href are links", { timeout: 15_000 }, async () => {
    mount(() => (
      <Menu trigger="Resources">
        <MenuItem href="#badge">Badge</MenuItem>
        <MenuItem disabled>Coming soon</MenuItem>
      </Menu>
    ));
    await page.getByRole("button", { name: "Resources" }).click();
    const badge = page.getByRole("menuitem", { name: "Badge" });

    await expect.element(badge).toHaveAttribute("href", "#badge");
    await expect
      .element(page.getByRole("menuitem", { name: "Coming soon" }))
      .toHaveAttribute("aria-disabled", "true");
  });

  it(
    "a scroll area is a named region and a resizer moves with the keyboard",
    { timeout: 15_000 },
    async () => {
      const host = mount(() => (
        <>
          <ScrollArea label="Release notes" height={80}>
            <p style={{ height: "400px" }}>Long notes</p>
          </ScrollArea>
          <Resizable height={100}>
            <ResizablePanel defaultSize={30}>Files</ResizablePanel>
            <Resizer label="Resize files" />
            <ResizablePanel>Editor</ResizablePanel>
          </Resizable>
        </>
      ));

      await expect
        .element(page.getByRole("region", { name: "Release notes" }))
        .toBeVisible();

      const handle = page.getByRole("separator", { name: "Resize files" });

      await expect.element(handle).toHaveAttribute("aria-valuenow", "30");

      host.querySelector<HTMLElement>("[data-slot=resizable-handle]")?.focus();
      await userEvent.keyboard("{ArrowRight}");
      await vi.waitFor(() => {
        expect(
          Number(handle.element().getAttribute("aria-valuenow")),
        ).toBeGreaterThan(30);
      });
    },
  );

  it(
    "an agent finds the controls by their labels",
    { timeout: 15_000 },
    async () => {
      mount(() => (
        <>
          <Input label="Email" />
          <Select label="Framework" items={["Solid", "Vue"]} />
          <SegmentGroup label="Package manager" items={["npm", "pnpm"]} />
          <Checkbox label="Join the beta" />
        </>
      ));

      await expect
        .element(page.getByRole("textbox", { name: "Email" }))
        .toBeVisible();

      const labels = createAgent()
        .snapshot()
        .map((entry) => entry.label);

      expect(labels).toStrictEqual(
        expect.arrayContaining([
          "Email",
          "Framework",
          "Package manager",
          "Join the beta",
        ]),
      );
    },
  );
});
