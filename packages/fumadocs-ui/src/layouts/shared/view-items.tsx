import type { JSX } from "@solidjs/web";

import { Text } from "@lucide/solid";

import { t } from "@/utils/t";

import {
  SciraIcon,
  ChatGPTIcon,
  ClaudeIcon,
  CursorIcon,
  GitHubIcon,
} from "./service-icons";

interface ViewOptions {
  /**
   * A URL to the raw Markdown/MDX content of page
   */
  markdownUrl?: string;

  /**
   * Source file URL on GitHub
   */
  githubUrl?: string;

  /**
   * The page URL the AI prompts ask to read.
   *
   * Defaults to the URL the reader is on, without query and hash (the router
   * pathname during server rendering). Set it when the site should hand out a
   * canonical URL instead.
   */
  pageUrl?: string;
}

interface ViewItem {
  title: string;
  href: string;
  icon: JSX.Element;
}

/** The services that can open the page with a prompt about it. */
function assistantItems(prompt: string): ViewItem[] {
  return [
    {
      title: t("Open in Scira AI"),
      href: `https://scira.ai/?${new URLSearchParams({ q: prompt })}`,
      icon: <SciraIcon />,
    },
    {
      title: t("Open in ChatGPT"),
      href: `https://chatgpt.com/?${new URLSearchParams({ prompt, hints: "search" })}`,
      icon: <ChatGPTIcon />,
    },
    {
      title: t("Open in Claude"),
      href: `https://claude.ai/new?${new URLSearchParams({ q: prompt })}`,
      icon: <ClaudeIcon />,
    },
    {
      title: t("Open in Cursor"),
      href: `https://cursor.com/link/prompt?${new URLSearchParams({ text: prompt })}`,
      icon: <CursorIcon />,
    },
  ];
}

/**
 * Lists the places that can open the page: GitHub, its Markdown file and AI
 * assistants.
 */
function viewItems(options: ViewOptions, pathname: string): ViewItem[] {
  const { pageUrl, markdownUrl, githubUrl } = options;
  const currentUrl =
    typeof window === "undefined"
      ? pathname
      : globalThis.location.origin + globalThis.location.pathname;
  const prompt = t("Read {url}, I want to ask questions about it.", {
    variables: { url: pageUrl ?? currentUrl },
  });
  const items: ViewItem[] = [];
  if (githubUrl !== undefined && githubUrl !== "") {
    items.push({
      title: t("Open in GitHub"),
      href: githubUrl,
      icon: <GitHubIcon />,
    });
  }
  if (markdownUrl !== undefined && markdownUrl !== "") {
    items.push({
      title: t("View as Markdown"),
      href: withBasePath(markdownUrl),
      icon: <Text />,
    });
  }
  return [...items, ...assistantItems(prompt)];
}

/** Adds the base path of the site to a path. */
function withBasePath(href: string): string {
  // ignore external
  if (/^\w+:/u.test(href) || href.startsWith("//")) {
    return href;
  }

  // only typed on Vite, destructuring would make Vite inline the whole env object
  const base =
    (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env
      ?.BASE_URL ?? "";
  return base.replace(/\/$/u, "") + href;
}

export type { ViewOptions };
export { withBasePath, viewItems };
