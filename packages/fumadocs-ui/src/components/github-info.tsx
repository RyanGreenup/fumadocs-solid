import type { ComponentProps } from "@solidjs/web";

import { GitFork, Star } from "@lucide/solid";
import { createMemo, Loading, omit } from "solid-js";

import { cn } from "@/utils/cn";

export interface FetchRepositoryInfoOptions {
  owner: string;
  repo: string;

  baseUrl?: string;
  token?: string;
  fetchOptions?: RequestInit;
}

export interface RepositoryInfo {
  stars: number;
  forks: number;
}

export interface GithubInfoProps
  extends ComponentProps<"a">, FetchRepositoryInfoOptions {
  locale?: Intl.LocalesArgument;
}

export async function fetchRepositoryInfo({
  owner,
  repo,
  token,
  baseUrl = "https://api.github.com",
  fetchOptions = {
    // default revalidate options for Next.js (optional)
    next: {
      revalidate: 60,
    },
  } as RequestInit,
}: FetchRepositoryInfoOptions): Promise<RepositoryInfo> {
  const endpoint = `${baseUrl}/repos/${owner}/${repo}`;
  const headers = new Headers(fetchOptions.headers);

  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(endpoint, {
    ...fetchOptions,
    headers,
  } as RequestInit);

  if (!response.ok) {
    const message = await response.text();

    throw new Error(`Failed to fetch repository data: ${message}`);
  }

  const data = await response.json();
  return {
    stars: data.stargazers_count,
    forks: data.forks_count,
  };
}

/**
 * Uses compact notation (e.g., 1.5K, 2.3M).
 */
const formatterOptions: Intl.NumberFormatOptions = {
  notation: "compact",
  maximumFractionDigits: 1,
};

const defaultFormatter = new Intl.NumberFormat(undefined, formatterOptions);

const pending = new Map<string, Promise<RepositoryInfo>>();

export function GithubInfo(props: GithubInfoProps) {
  const info = createMemo(() => {
    const { repo, owner, token, baseUrl, fetchOptions } = props;
    if (token || fetchOptions) {
      return fetchRepositoryInfo({ repo, owner, token, baseUrl, fetchOptions });
    }

    // Deduplicate concurrent public requests without caching credentials or failures.
    const key = `${baseUrl ?? "https://api.github.com"}/repos/${owner}/${repo}`;
    let request = pending.get(key);
    if (!request) {
      request = fetchRepositoryInfo({ repo, owner, baseUrl }).finally(() =>
        pending.delete(key),
      );
      pending.set(key, request);
    }
    return request;
  });
  const formatter = createMemo(() =>
    props.locale
      ? new Intl.NumberFormat(props.locale, formatterOptions)
      : defaultFormatter,
  );

  return (
    <a
      href={`https://github.com/${props.owner}/${props.repo}`}
      rel="noreferrer noopener"
      target="_blank"
      {...omit(
        props,
        "repo",
        "owner",
        "token",
        "baseUrl",
        "fetchOptions",
        "locale",
        "children",
      )}
      class={cn(
        "flex flex-col gap-1.5 p-2 rounded-lg text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground hover:bg-fd-accent",
        props.class,
      )}
    >
      <p class="flex items-center gap-2 truncate">
        <svg fill="currentColor" viewBox="0 0 24 24" class="size-3.5">
          <title>GitHub</title>
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
        {props.owner}/{props.repo}
      </p>
      <Loading>
        <div class="flex text-xs items-center gap-1 text-fd-muted-foreground">
          <Star class="size-3" />
          <span>
            <span class="sr-only">Stars: </span>
            {formatter().format(info().stars)}
          </span>
          <GitFork class="size-3 ms-2" />
          <span>
            <span class="sr-only">Forks: </span>
            {formatter().format(info().forks)}
          </span>
        </div>
      </Loading>
    </a>
  );
}
