import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

import { Link } from "fumadocs-ui/framework";

import { appName, docsRoute, gitConfig } from "./shared";

export const componentGuide = "component-guide";

export const homeLinks = [
  { text: "Docs", url: docsRoute },
  { text: "Components", url: `${docsRoute}/${componentGuide}` },
  { text: "Examples", url: `${docsRoute}/${componentGuide}#follow-a-question` },
];

/** The options that every layout of the site shares. */
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (props) => (
        <Link {...props} href="/">
          <span class="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
            <span class="home-sprite home-sprite-mark">
              <img
                src="/home/mark.png"
                alt=""
                width="32"
                height="32"
                class="[image-rendering:pixelated]"
              />
            </span>
            {appName}
          </span>
        </Link>
      ),
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
