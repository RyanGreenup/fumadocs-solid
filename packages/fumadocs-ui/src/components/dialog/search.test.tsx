import { settle as settleUi } from "@ui-sdk/core/testing";
import { createDialogController } from "@ui-sdk/react/dialog";
import { FrameworkProvider } from "fumadocs-core/framework";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test } from "vitest";

import {
  SearchDialog,
  SearchDialogContent,
  SearchDialogInput,
  SearchDialogOverlay,
} from "./search";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const dialogController = createDialogController();
let setOpen: (open: boolean) => void = () => {};

function Fixture() {
  const [open, set] = useState(false);
  const [search, setSearch] = useState("");
  setOpen = set;
  return (
    <FrameworkProvider
      usePathname={() => "/"}
      useParams={() => ({})}
      useRouter={() => ({ push() {}, refresh() {} })}
    >
      <a href="#first">First link</a>
      <SearchDialog
        dialogController={dialogController}
        open={open}
        onOpenChange={set}
        search={search}
        onSearchChange={setSearch}
      >
        <SearchDialogOverlay />
        <SearchDialogContent>
          <SearchDialogInput />
        </SearchDialogContent>
      </SearchDialog>
    </FrameworkProvider>
  );
}

async function settle() {
  await act(async () => {
    await settleUi();
  });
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

beforeEach(async () => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<Fixture />));
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

test("the first Escape closes search, even with a query typed", async () => {
  await act(async () => setOpen(true));
  await settle();
  expect(dialog()?.hidden).toBe(false);
  const input = dialog()?.querySelector("input");
  expect(input).toBeTruthy();
  input!.focus();
  await act(async () => {
    input!.value = "hello";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
  });

  await act(async () => press("Escape"));
  await settle();

  expect(dialog()?.hidden ?? true).toBe(true);
});

test("opened from a link, closing returns focus to it", async () => {
  const link = document.querySelector<HTMLAnchorElement>('a[href="#first"]')!;
  link.focus();
  await act(async () => setOpen(true));
  await settle();
  expect(dialog()?.contains(document.activeElement)).toBe(true);

  await act(async () => press("Escape"));
  await settle();

  expect(document.activeElement).toBe(link);
});
