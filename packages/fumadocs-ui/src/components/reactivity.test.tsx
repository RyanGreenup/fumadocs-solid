import type { DiagnosticsArtifact } from "@solidjs/diagnostics";
import type { JSX } from "@solidjs/web";

import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createDialogController } from "@ui-sdk/solid/dialog";
import { flush, omit } from "solid-js";
import { beforeAll, describe, expect, onTestFinished, it, vi } from "vitest";

import { TreeContextProvider } from "@/contexts/tree";
import { FrameworkContext } from "@/framework";
import { DocsLayout } from "@/layouts/docs";
import { DocsPage } from "@/layouts/docs/page";

import { Accordions } from "./accordion";
import { CodeBlock, Pre } from "./codeblock";
import { SearchDialog, SearchDialogContent } from "./dialog/search";
import { GithubInfo } from "./github-info";
import { Tab, Tabs } from "./tabs";
import { Tabs as UnstyledTabs, TabsContent } from "./ui/tabs";

/** HOT_SCOPE_TIME measures wall-clock time, so a busy machine alone can trip it. */
function expectQuiet(artifact: DiagnosticsArtifact): void {
  expectNoDiagnostics(artifact, { allow: ["HOT_SCOPE_TIME"] });
}

function mount(body: () => JSX.Element): {
  host: HTMLDivElement;
  dispose: () => void;
} {
  const host = document.createElement("div");
  document.body.append(host);
  const remove = render(body, host);
  const dispose = (): void => {
    remove();
    host.remove();
  };
  onTestFinished(dispose);
  flush();
  return { host, dispose };
}

const slots: [name: string, body: (Probe: () => JSX.Element) => JSX.Element][] =
  [
    [
      "code block title",
      (Probe) => (
        <CodeBlock title={<Probe />}>
          <Pre>code</Pre>
        </CodeBlock>
      ),
    ],
    [
      "tabs label",
      (Probe) => (
        <Tabs items={["npm"]} label={<Probe />}>
          <Tab>npm install</Tab>
        </Tabs>
      ),
    ],
    [
      "table of contents header",
      (Probe) => {
        const tree = { name: "Docs", children: [] };
        // A stable object: an inline one would be rebuilt by every read of the prop.
        const options = {
          get header() {
            return <Probe />;
          },
        };
        return (
          <FrameworkContext
            value={{
              pathname: () => "/docs",
              router: {
                push: vi.fn<(url: string) => void>(),
                replace: vi.fn<(url: string) => void>(),
              },
            }}
          >
            <TreeContextProvider tree={tree}>
              <DocsLayout tree={tree}>
                <DocsPage
                  tableOfContent={options}
                  tableOfContentPopover={{ enabled: false }}
                />
              </DocsLayout>
            </TreeContextProvider>
          </FrameworkContext>
        );
      },
    ],
  ];

describe("component reactivity", () => {
  beforeAll(() => {
    vi.stubGlobal("matchMedia", (query: string): Partial<MediaQueryList> => ({
      matches: false,
      media: query,
      addEventListener: vi.fn<() => void>(),
      removeEventListener: vi.fn<() => void>(),
    }));
  });

  it.each(slots)(
    "%s is built once and quietly",
    { timeout: 5000 },
    async (name, body) => {
      const built = vi.fn<() => void>();
      function Probe(): JSX.Element {
        built();
        return <b>probe</b>;
      }
      const { artifact } = await captureArtifact(
        () => mount(() => body(Probe)),
        {
          scenario: `mount ${name}`,
        },
      );

      expect(built).toHaveBeenCalledOnce();

      expectQuiet(artifact);
    },
  );

  it(
    "repository info loads after an earlier request that never settled",
    { timeout: 5000 },
    async () => {
      // Hydration runs an adopted memo with a fetch that never settles.
      const fetch = vi.spyOn(globalThis, "fetch");
      onTestFinished(() => {
        fetch.mockRestore();
      });
      fetch.mockReturnValueOnce(Promise.withResolvers<Response>().promise);
      mount(() => <GithubInfo owner="example" repo="demo" />).dispose();

      fetch.mockResolvedValue(
        Response.json({ stargazers_count: 7, forks_count: 3 }),
      );
      const { host } = mount(() => <GithubInfo owner="example" repo="demo" />);
      await vi.waitFor(() => {
        flush();

        expect(host.textContent).toContain("Stars: 7");
      });
    },
  );

  // Wrappers forward props with a spread, which makes reading them reactive.
  const forwarded: [name: string, body: (props: object) => JSX.Element][] = [
    [
      "accordions",
      (props) => {
        const rest = omit(props);
        return <Accordions {...rest} />;
      },
    ],
    [
      "tab panel",
      (props) => {
        const rest = omit(props);
        return (
          <UnstyledTabs defaultValue="a">
            <TabsContent value="a" {...rest} />
          </UnstyledTabs>
        );
      },
    ],
    [
      "search dialog content",
      (props) => {
        const rest = omit(props);
        return (
          <SearchDialog
            open
            search=""
            onSearchChange={vi.fn<(value: string) => void>()}
            onOpenChange={vi.fn<(open: boolean) => void>()}
            dialogController={createDialogController()}
            data={undefined}
          >
            <SearchDialogContent {...rest} />
          </SearchDialog>
        );
      },
    ],
  ];

  it.each(forwarded)(
    "%s accepts forwarded props quietly",
    { timeout: 5000 },
    async (name, body) => {
      const ref = vi.fn<() => void>();
      function Wrapper(props: { ref: () => void }): JSX.Element {
        return body(props);
      }
      const { artifact } = await captureArtifact(
        () =>
          mount(() => (
            <Wrapper
              ref={() => {
                ref();
              }}
            />
          )),
        { scenario: `forward props to ${name}` },
      );
      expectQuiet(artifact);

      expect(ref).toHaveBeenCalledOnce();
    },
  );
});
