import type { AdvancedIndex, SearchAPI } from "fumadocs-core/search/server";
import type { Mock } from "vitest";

import { render } from "@solidjs/web";
import { createDialogController } from "@ui-sdk/solid/dialog";
import {
  createI18nSearchAPI,
  createSearchAPI,
} from "fumadocs-core/search/server";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FrameworkContext } from "@/framework";

import StaticSearchPreset from "./search-static";

const dialogController = createDialogController();
let cleanup!: (() => void) | undefined;

function page(name: string, content: string, tag?: string): AdvancedIndex {
  return {
    id: name,
    title: name,
    url: `/docs/${name.toLowerCase()}`,
    tag,
    structuredData: {
      headings: [],
      contents: [{ heading: undefined, content }],
    },
  };
}

/** Search a real export of `server`. Databases are cached by `api`, so each test needs its own. */
async function searchFor(
  term: string,
  server: SearchAPI,
  props: { api: string; locale?: string; defaultTag?: string },
): Promise<{ fetchMock: Mock<(url: string) => Promise<Response>> }> {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(() =>
    server.staticGET(),
  );
  vi.stubGlobal("fetch", fetchMock);
  const host = document.createElement("div");
  document.body.append(host);
  const router = {
    push: vi.fn<(url: string) => void>(),
    replace: vi.fn<(url: string) => void>(),
  };
  const dispose = render(
    () => (
      <FrameworkContext value={{ pathname: () => "/docs", router }}>
        <StaticSearchPreset
          api={props.api}
          locale={props.locale}
          options={{
            dialogController,
            open: true,
            onOpenChange: vi.fn<(open: boolean) => void>(),
            delayMs: 0,
            defaultTag: props.defaultTag,
          }}
        />
      </FrameworkContext>
    ),
    host,
  );
  cleanup = () => {
    dispose();
    host.remove();
  };
  flush();
  const input = await vi.waitUntil(() =>
    document.querySelector<HTMLInputElement>('[role="dialog"] input'),
  );
  input.value = term;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flush();
  return { fetchMock };
}

const text = (): string => {
  flush();
  return document.querySelector('[role="dialog"]')?.textContent ?? "";
};

describe("static search", () => {
  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
    vi.unstubAllGlobals();
  });

  it(
    "finds passages in an exported index, grouped under their page",
    { timeout: 5000 },
    async () => {
      const server = createSearchAPI("advanced", {
        indexes: [
          page("Install", "Add the walrus package"),
          page("Deploy", "Ship the penguin build"),
        ],
      });
      const { fetchMock } = await searchFor("walrus", server, {
        api: "/advanced.json",
      });

      await vi.waitFor(() => {
        expect(text()).toContain("walrus package");
      });

      expect(text()).toContain("Install");
      expect(text()).not.toContain("Deploy");
      expect(fetchMock).toHaveBeenCalledExactlyOnceWith("/advanced.json");
    },
  );

  it("finds pages in a simple index", { timeout: 5000 }, async () => {
    const server = createSearchAPI("simple", {
      indexes: [
        {
          title: "Install",
          content: "Add the walrus package",
          url: "/install",
        },
        { title: "Deploy", content: "Ship the penguin build", url: "/deploy" },
      ],
    });
    await searchFor("walrus", server, { api: "/simple.json" });

    await vi.waitFor(() => {
      expect(text()).toContain("Install");
    });

    expect(text()).not.toContain("Deploy");
  });

  it(
    "only returns pages with the selected tag",
    { timeout: 5000 },
    async () => {
      const server = createSearchAPI("advanced", {
        indexes: [
          page("Guide", "Feed the walrus", "guide"),
          page("Reference", "The walrus type", "api"),
        ],
      });
      await searchFor("walrus", server, {
        api: "/tags.json",
        defaultTag: "api",
      });

      await vi.waitFor(() => {
        expect(text()).toContain("Reference");
      });

      expect(text()).not.toContain("Guide");
    },
  );

  it(
    "only returns pages of the current locale from an i18n index",
    { timeout: 5000 },
    async () => {
      const server = createI18nSearchAPI("advanced", {
        i18n: { languages: ["en", "fr"], defaultLanguage: "en" },
        indexes: [
          { ...page("English", "Feed the walrus"), locale: "en" },
          { ...page("French", "Nourrir le walrus"), locale: "fr" },
        ],
      });
      await searchFor("walrus", server, { api: "/i18n.json", locale: "fr" });

      await vi.waitFor(() => {
        expect(text()).toContain("French");
      });

      expect(text()).not.toContain("English");
    },
  );
});
