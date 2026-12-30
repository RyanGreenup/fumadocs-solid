import type { ComponentProps, JSX } from "@solidjs/web";

import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import type { DocsPageProps as DocsLayoutPageProps } from "./layouts/docs/page";

import { useIsDocsLayout } from "./layouts/docs/client";
import {
  DocsPage as DocsLayoutPage,
  EditOnGitHub as DocsEditOnGitHub,
  PageLastUpdate as DocsLastUpdate,
} from "./layouts/docs/page";
import {
  DocsPage as NotebookLayoutPage,
  EditOnGitHub as NotebookEditOnGitHub,
  PageLastUpdate as NotebookLastUpdate,
} from "./layouts/notebook/page";

interface EditOnGitHubOptions extends Omit<
  ComponentProps<"a">,
  "href" | "children"
> {
  owner: string;
  repo: string;

  /**
   * SHA or ref (branch or tag) name.
   *
   * @default main
   */
  sha?: string;

  /**
   * File path in the repo
   */
  path: string;
}

interface DocsPageProps extends DocsLayoutPageProps {
  editOnGithub?: EditOnGitHubOptions;
  lastUpdate?: Date | string | number;
}

const docsParts = {
  Page: DocsLayoutPage,
  EditOnGitHub: DocsEditOnGitHub,
  PageLastUpdate: DocsLastUpdate,
};
const notebookParts = {
  Page: NotebookLayoutPage,
  EditOnGitHub: NotebookEditOnGitHub,
  PageLastUpdate: NotebookLastUpdate,
};

/**
 * For separate MDX page
 */
function withArticle(props: ComponentProps<"main">): JSX.Element {
  const rest = omit(props, "children");
  return (
    <main
      {...rest}
      class={cn("w-full max-w-[1400px] mx-auto px-4 py-12", props.class)}
    >
      <article class="prose">{props.children}</article>
    </main>
  );
}

/**
 * A page of the docs or notebook layout, with its edit link and last update.
 */
function DocsPage(props: DocsPageProps): JSX.Element {
  const parts = useIsDocsLayout() ? docsParts : notebookParts;
  const lastUpdate = (): Date | undefined => {
    const value = props.lastUpdate ?? undefined;
    return value === undefined ? undefined : new Date(value);
  };

  const rest = omit(props, "lastUpdate", "editOnGithub", "children");
  return (
    <parts.Page {...rest}>
      {props.children}
      <div class="flex flex-row flex-wrap items-center justify-between gap-4 empty:hidden">
        <Show when={props.editOnGithub}>
          {(edit) => (
            <parts.EditOnGitHub
              href={`https://github.com/${edit().owner}/${edit().repo}/blob/${edit().sha ?? "main"}/${encodeURI(edit().path.replace(/^\//u, ""))}`}
            />
          )}
        </Show>
        <Show when={lastUpdate()}>
          {(date) => <parts.PageLastUpdate date={date()} />}
        </Show>
      </div>
    </parts.Page>
  );
}

export type { DocsPageProps };
export { withArticle, DocsPage };
export {
  DocsDescription,
  DocsTitle,
  EditOnGitHub,
  DocsBody,
  PageBreadcrumb,
  PageLastUpdate,
} from "./layouts/docs/page";
