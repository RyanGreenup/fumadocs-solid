import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

import { appName, gitConfig } from "./shared";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span class="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
          <img
            src="/home/mark.png"
            alt=""
            width="32"
            height="32"
            class="[image-rendering:pixelated]"
          />
          {appName}
        </span>
      ),
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
