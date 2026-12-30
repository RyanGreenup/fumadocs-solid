import type { ComponentProps, JSX } from "@solidjs/web";

import { Copy, Check } from "@lucide/solid";
import { isDev } from "@solidjs/web";
import { Button } from "@ui-sdk/solid/button";
import { createSignal, omit, Show } from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { useCopyButton } from "@/utils/use-copy-button";

import { withBasePath } from "./view-items";

const cache = new Map<string, string>();

/**
 * see https://fumadocs.dev/docs/integrations/llms#page-actions to customize.
 */
function MarkdownCopyButton(
  props: ComponentProps<typeof Button> & {
    /**
     * A URL to fetch the raw Markdown/MDX content of page
     */
    markdownUrl: string;
  },
): JSX.Element {
  const [isLoading, setLoading] = createSignal(false);
  const [checked, onClick] = useCopyButton(async () => {
    const markdownUrl = withBasePath(props.markdownUrl);
    const cached = cache.get(markdownUrl);
    if (cached !== undefined && cached !== "") {
      await navigator.clipboard.writeText(cached);
      return;
    }

    setLoading(true);

    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": fetch(markdownUrl).then(async (res) => {
            if (!res.ok) {
              throw new Error(`Failed to fetch ${markdownUrl}: ${res.status}`);
            }
            const content = await res.text();
            if (!isDev) {
              cache.set(markdownUrl, content);
            }
            return content;
          }),
        }),
      ]);
    } finally {
      setLoading(false);
    }
  });

  const label = (): string =>
    checked() ? t("Copied Markdown") : t("Copy Markdown");
  const rest = omit(props, "markdownUrl", "disabled", "children", "class");
  return (
    <Button
      disabled={isLoading() || props.disabled}
      aria-live="polite"
      onClick={onClick}
      {...rest}
      class={(state) =>
        cn(
          buttonVariants({
            variant: "secondary",
            size: "sm",
            class: "gap-2 [&_svg]:size-3.5 [&_svg]:text-fd-muted-foreground",
          }),
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    >
      {(state) => (
        <>
          <Show when={checked()} fallback={<Copy />}>
            <Check />
          </Show>
          {typeof props.children === "function"
            ? props.children(state)
            : (props.children ?? label())}
        </>
      )}
    </Button>
  );
}

export { MarkdownCopyButton };
export { ViewOptionsPopover } from "./view-options";
