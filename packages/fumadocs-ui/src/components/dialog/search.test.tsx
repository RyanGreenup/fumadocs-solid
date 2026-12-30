import type { JSX } from "@solidjs/web";

import { render } from "@solidjs/web";
import { settle } from "@ui-sdk/core/testing";
import { createDialogController } from "@ui-sdk/solid/dialog";
import { setTimeout } from "node:timers/promises";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { present } from "@/utils/present";

import {
  SearchDialog,
  SearchDialogContent,
  SearchDialogInput,
  SearchDialogOverlay,
} from "./search";

let host!: HTMLDivElement;
let dispose!: () => void;
let setOpen!: (open: boolean) => void;
const dialogController = createDialogController();

function Fixture(): JSX.Element {
  const [open, set] = createSignal(false);
  const [search, setSearch] = createSignal("");
  setOpen = (value): void => {
    set(value);
  };
  return (
    <>
      <a href="#first">First link</a>
      <SearchDialog
        dialogController={dialogController}
        open={open()}
        onOpenChange={(value) => {
          set(value);
        }}
        search={search()}
        onSearchChange={(value) => {
          setSearch(value);
        }}
      >
        <SearchDialogOverlay />
        <SearchDialogContent>
          <SearchDialogInput />
        </SearchDialogContent>
      </SearchDialog>
    </>
  );
}

async function update(fn?: () => void): Promise<void> {
  fn?.();
  flush();
  await settle();
  await setTimeout(50);
  flush();
  await settle();
}

function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="dialog"]');
}

function isOpen(): boolean {
  return dialog()?.hidden === false;
}

function press(key: string): void {
  const target = document.activeElement ?? document.body;
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

describe("search dialog", () => {
  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    dispose = render(() => <Fixture />, host);
  });

  afterEach(() => {
    dispose();
    host.remove();
  });

  it(
    "the first Escape closes search, even with a query typed",
    { timeout: 5000 },
    async () => {
      await update(() => {
        setOpen(true);
      });

      expect(isOpen()).toBe(true);

      const input = present(dialog()?.querySelector("input"), "search input");
      input.focus();
      await update(() => {
        input.value = "hello";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });

      await update(() => {
        press("Escape");
      });

      expect(isOpen()).toBe(false);
    },
  );

  it(
    "opened from a link, closing returns focus to it",
    { timeout: 5000 },
    async () => {
      const link = present(
        document.querySelector<HTMLAnchorElement>('a[href="#first"]'),
        "link",
      );
      link.focus();
      await update(() => {
        setOpen(true);
      });

      expect(dialog()?.contains(document.activeElement)).toBe(true);

      await update(() => {
        press("Escape");
      });

      expect(document.activeElement).toBe(link);
    },
  );
});
