import type { ComponentProps } from "@solidjs/web";

import { omit, Show } from "solid-js";

import { cn } from "@/utils/cn";

import { useIsDocsLayout } from "./layouts/docs/client";
import * as Docs from "./layouts/docs/page";
import * as Notebook from "./layouts/notebook/page";

export {
  DocsDescription,
  DocsTitle,
  EditOnGitHub,
  DocsBody,
  PageBreadcrumb,
  PageLastUpdate,
} from "./layouts/docs/page";

interface EditOnGitHubOptions extends Omit<
  ComponentProps<"a">,
  "href" | "children"
> {
  owner: string;
  repo: string;

  /**
   * SHA or ref (branch or tag) name.
   *
   * @defaultValue main
   */
  sha?: string;

  /**
   * File path in the repo
   */
  path: string;
}

export interface DocsPageProps extends Docs.DocsPageProps {
  editOnGithub?: EditOnGitHubOptions;
  lastUpdate?: Date | string | number;
}

/**
 * For separate MDX page
 */
export function withArticle(props: ComponentProps<"main">) {
  return (
    <main
      {...omit(props, "children")}
      class={cn("w-full max-w-[1400px] mx-auto px-4 py-12", props.class)}
    >
      <article class="prose">{props.children}</article>
    </main>
  );
}

export function DocsPage(props: DocsPageProps) {
  const { DocsPage, EditOnGitHub, PageLastUpdate } = useIsDocsLayout()
    ? Docs
    : Notebook;

  return (
    <DocsPage {...omit(props, "lastUpdate", "editOnGithub", "children")}>
      {props.children}
      <div class="flex flex-row flex-wrap items-center justify-between gap-4 empty:hidden">
        <Show when={props.editOnGithub}>
          {(edit) => (
            <EditOnGitHub
              href={`https://github.com/${edit().owner}/${edit().repo}/blob/${edit().sha ?? "main"}/${encodeURI(edit().path.replace(/^\//, ""))}`}
            />
          )}
        </Show>
        {props.lastUpdate != null && (
          <PageLastUpdate date={new Date(props.lastUpdate)} />
        )}
      </div>
    </DocsPage>
  );
}
