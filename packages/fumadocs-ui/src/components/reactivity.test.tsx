import {
  captureArtifact,
  expectNoDiagnostics,
  type DiagnosticsArtifact,
} from "@solidjs/diagnostics";
import { type JSX, render } from "@solidjs/web";
import { createDialogController } from "@ui-sdk/solid/dialog";
import { createSignal, flush, omit } from "solid-js";
import { beforeAll, expect, onTestFinished, test, vi } from "vitest";

import { TreeContextProvider } from "@/contexts/tree";
import { FrameworkContext } from "@/framework";
import { DocsLayout } from "@/layouts/docs";
import { DocsPage } from "@/layouts/docs/page";

import { Accordions } from "./accordion";
import { CodeBlock, Pre } from "./codeblock";
import { SearchDialog, SearchDialogContent } from "./dialog/search";
import { GithubInfo } from "./github-info";
import { Tab, Tabs } from "./tabs";
import * as Unstyled from "./ui/tabs";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});

/** HOT_SCOPE_TIME measures wall-clock time, so a busy machine alone can trip it. */
function expectQuiet(artifact: DiagnosticsArtifact) {
  expectNoDiagnostics(artifact, { allow: ["HOT_SCOPE_TIME"] });
}

function mount(body: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const remove = render(body, host);
  const dispose = () => {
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
        const [pathname] = createSignal("/docs");
        const tree = { name: "Docs", children: [] };
        // A stable object: an inline one would be rebuilt by every read of the prop.
        const options = {
          get header() {
            return <Probe />;
          },
        };
        return (
          <FrameworkContext
            value={{ pathname, router: { push() {}, replace() {} } }}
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

test.each(slots)("%s is built once and quietly", async (name, body) => {
  const built = vi.fn();
  function Probe(): JSX.Element {
    built();
    return <b>probe</b>;
  }
  const { artifact } = await captureArtifact(() => mount(() => body(Probe)), {
    scenario: `mount ${name}`,
  });
  expect(built).toHaveBeenCalledTimes(1);
  expectQuiet(artifact);
});

test("repository info loads after an earlier request that never settled", async () => {
  // Hydration runs an adopted memo with a fetch that never settles.
  const fetch = vi.spyOn(globalThis, "fetch");
  onTestFinished(() => fetch.mockRestore());
  fetch.mockReturnValueOnce(new Promise<Response>(() => {}));
  mount(() => <GithubInfo owner="example" repo="demo" />).dispose();

  fetch.mockResolvedValue(
    Response.json({ stargazers_count: 7, forks_count: 3 }),
  );
  const { host } = mount(() => <GithubInfo owner="example" repo="demo" />);
  await vi.waitFor(() => {
    flush();
    expect(host.textContent).toContain("Stars: 7");
  });
});

// Wrappers forward props with a spread, which makes reading them reactive.
const forwarded: [name: string, body: (props: object) => JSX.Element][] = [
  ["accordions", (props) => <Accordions {...omit(props)} />],
  [
    "tab panel",
    (props) => (
      <Unstyled.Tabs defaultValue="a">
        <Unstyled.TabsContent value="a" {...omit(props)} />
      </Unstyled.Tabs>
    ),
  ],
  [
    "search dialog content",
    (props) => (
      <SearchDialog
        open
        search=""
        onSearchChange={() => {}}
        onOpenChange={() => {}}
        dialogController={createDialogController()}
        data={undefined}
      >
        <SearchDialogContent {...omit(props)} />
      </SearchDialog>
    ),
  ],
];

test.each(forwarded)(
  "%s accepts forwarded props quietly",
  async (name, body) => {
    const ref = vi.fn();
    function Wrapper(props: { ref: () => void }) {
      return body(props);
    }
    const { artifact } = await captureArtifact(
      () => mount(() => <Wrapper ref={ref} />),
      { scenario: `forward props to ${name}` },
    );
    expectQuiet(artifact);
    expect(ref).toHaveBeenCalledTimes(1);
  },
);
