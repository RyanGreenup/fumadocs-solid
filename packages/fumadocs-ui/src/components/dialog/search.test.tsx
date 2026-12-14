import { render } from "@solidjs/web";
import { settle } from "@ui-sdk/core/testing";
import { createDialogController } from "@ui-sdk/solid/dialog";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vitest";

import {
  SearchDialog,
  SearchDialogContent,
  SearchDialogInput,
  SearchDialogOverlay,
} from "./search";

let host: HTMLDivElement;
let dispose: () => void;
let setOpen: (open: boolean) => void;
const dialogController = createDialogController();

function Fixture() {
  const [open, set] = createSignal(false);
  const [search, setSearch] = createSignal("");
  setOpen = set;
  return (
    <>
      <a href="#first">First link</a>
      <SearchDialog
        dialogController={dialogController}
        open={open()}
        onOpenChange={set}
        search={search()}
        onSearchChange={setSearch}
      >
        <SearchDialogOverlay />
        <SearchDialogContent>
          <SearchDialogInput />
        </SearchDialogContent>
      </SearchDialog>
    </>
  );
}

async function update(fn?: () => void) {
  fn?.();
  flush();
  await settle();
  await new Promise((resolve) => setTimeout(resolve, 50));
  flush();
  await settle();
}

function dialog() {
  return document.querySelector<HTMLElement>('[role="dialog"]');
}

function press(key: string) {
  const target = document.activeElement ?? document.body;
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  dispose = render(() => <Fixture />, host);
});

afterEach(() => {
  dispose();
  host.remove();
});

test("the first Escape closes search, even with a query typed", async () => {
  await update(() => setOpen(true));
  expect(dialog()?.hidden).toBe(false);
  const input = dialog()?.querySelector("input");
  expect(input).toBeTruthy();
  input!.focus();
  await update(() => {
    input!.value = "hello";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await update(() => press("Escape"));

  expect(dialog()?.hidden ?? true).toBe(true);
});

test("opened from a link, closing returns focus to it", async () => {
  const link = document.querySelector<HTMLAnchorElement>('a[href="#first"]')!;
  link.focus();
  await update(() => setOpen(true));
  expect(dialog()?.contains(document.activeElement)).toBe(true);

  await update(() => press("Escape"));

  expect(document.activeElement).toBe(link);
});
