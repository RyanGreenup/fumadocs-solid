import type { ComponentProps, JSX } from "@solidjs/web";

import { MessageCircle } from "@lucide/solid";
import { Button } from "@ui-sdk/solid/button";
import {
  type Component,
  createMemo,
  dynamicComponent,
  omit,
  Show,
} from "solid-js";

import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/contexts/i18n";
import { Link, usePathname } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";

import {
  isLinkItemActive,
  type AIChatOptions,
  type BaseLayoutProps,
  type LinkItemType,
} from ".";
import {
  type LanguageSelectProps,
  type LanguageSelectTextProps,
  LanguageSelect,
  LanguageSelectText,
} from "./slots/language-select";
import {
  type SearchTriggerProps,
  type FullSearchTriggerProps,
  SearchTrigger,
  FullSearchTrigger,
} from "./slots/search-trigger";
import { type ThemeSwitchProps, ThemeSwitch } from "./slots/theme-switch";

export function LinkItem(
  props: Omit<ComponentProps<"a">, "href"> & {
    item: Extract<LinkItemType, { url: string }>;
  },
) {
  const pathname = usePathname();

  return (
    <Link
      href={props.item.url}
      external={props.item.external}
      {...omit(props, "item")}
      data-active={String(isLinkItemActive(props.item, pathname()))}
    />
  );
}

/**
 * The place of AI chat, docked by the layout on wide viewports, and floating on smaller ones.
 */
export function AIChatPanel(props: {
  open: boolean;
  class?: JSX.ClassValue;
  children: JSX.Element;
}) {
  const mounted = createMemo<boolean>((previous) => previous || props.open);

  return (
    <aside
      class={cn(
        "z-40 overflow-clip bg-fd-card text-fd-card-foreground layout:[--fd-ai-chat-width:min(--spacing(100),100vw---spacing(4))] transition-[width,margin,translate] duration-300 ease-in-out motion-reduce:transition-none max-xl:fixed max-xl:inset-y-2 max-xl:end-2 max-xl:w-(--fd-ai-chat-width) max-xl:rounded-2xl max-xl:border max-xl:shadow-xl",
        props.open
          ? "w-(--fd-ai-chat-width)"
          : // visible at once when opened, so it can take focus; hidden only after closing
            "invisible w-0 transition-[width,margin,translate,visibility] max-xl:translate-x-[calc(100%+--spacing(2))] rtl:max-xl:-translate-x-[calc(100%+--spacing(2))]",
        props.class,
      )}
    >
      {/* fixed width while resizing */}
      <div class="flex flex-col size-full xl:w-(--fd-ai-chat-width)">
        <Show when={mounted()}>{props.children}</Show>
      </div>
    </aside>
  );
}

/** a floating button toggling the chat, for layouts without one of their own */
export function AIChatTrigger(props: AIChatOptions) {
  return (
    <Button
      aria-expanded={props.open ? "true" : "false"}
      class={cn(
        buttonVariants({ variant: "secondary" }),
        "fixed inset-e-4 bottom-4 z-20 gap-2 rounded-2xl text-fd-muted-foreground shadow-lg transition-[translate,opacity] motion-reduce:transition-none",
        props.open && "translate-y-10 opacity-0",
      )}
      inert={props.open}
      onClick={() => props.onOpenChange(!props.open)}
    >
      <MessageCircle aria-hidden="true" class="size-4.5" />
      {t("Ask AI")}
    </Button>
  );
}

export interface BaseSlots {
  navTitle: Component<ComponentProps<"a">>;
  themeSwitch: Component<ThemeSwitchProps> | false;
  searchTrigger:
    | {
        sm: Component<SearchTriggerProps>;
        full: Component<FullSearchTriggerProps>;
      }
    | false;
  languageSelect:
    | {
        root: Component<LanguageSelectProps>;
        text: Component<LanguageSelectTextProps>;
      }
    | false;
}

export interface BaseSlotsProps<
  P extends BaseLayoutProps = BaseLayoutProps,
> extends Pick<P, "nav"> {
  themeSwitch: Omit<NonNullable<P["themeSwitch"]>, "enabled">;
  searchToggle: Omit<NonNullable<P["searchToggle"]>, "enabled">;
}

export function baseSlots({ useProps }: { useProps: () => BaseSlotsProps }) {
  function InlineThemeSwitch(props: ThemeSwitchProps) {
    const layout = useProps();
    return (
      <>
        {layout.themeSwitch.component ?? (
          <ThemeSwitch {...props} {...omit(layout.themeSwitch, "component")} />
        )}
      </>
    );
  }

  function InlineSearchTrigger(props: SearchTriggerProps) {
    const layout = useProps();
    return (
      <>
        {layout.searchToggle.components?.sm ?? (
          <SearchTrigger {...props} {...layout.searchToggle.sm} />
        )}
      </>
    );
  }

  function InlineSearchTriggerFull(props: FullSearchTriggerProps) {
    const layout = useProps();
    return (
      <>
        {layout.searchToggle.components?.lg ?? (
          <FullSearchTrigger {...props} {...layout.searchToggle.full} />
        )}
      </>
    );
  }

  function InlineNavTitle(props: ComponentProps<"a">) {
    const layout = useProps();
    const title = createMemo(() => layout.nav?.title);
    const Title = dynamicComponent(() => {
      const value = title();
      return typeof value === "function" ? value : Link;
    });
    const content = () => {
      const value = title();
      return typeof value === "function" ? props.children : value;
    };
    return (
      <Title
        {...props}
        href={
          layout.nav?.url ?? (typeof props.href === "string" ? props.href : "/")
        }
      >
        {content()}
      </Title>
    );
  }

  const languages = { root: LanguageSelect, text: LanguageSelectText };
  const search = { sm: InlineSearchTrigger, full: InlineSearchTriggerFull };

  return {
    useBaseSlots(options: BaseLayoutProps): {
      baseSlots: BaseSlots;
      baseProps: BaseSlotsProps;
    } {
      const i18n = useI18n();
      const searchToggle = createMemo(
        () => omit(options.searchToggle ?? {}, "enabled"),
        {
          lazy: true,
        },
      );
      const themeSwitch = createMemo(
        () => omit(options.themeSwitch ?? {}, "enabled"),
        {
          lazy: true,
        },
      );

      return {
        baseSlots: {
          get navTitle() {
            return options.slots?.navTitle ?? InlineNavTitle;
          },
          get themeSwitch() {
            return (
              options.themeSwitch?.enabled !== false &&
              (options.slots?.themeSwitch ?? InlineThemeSwitch)
            );
          },
          get languageSelect() {
            return (options.i18n ?? (i18n.locales?.length ?? 0) > 1)
              ? (options.slots?.languageSelect ?? languages)
              : false;
          },
          get searchTrigger() {
            return (
              options.searchToggle?.enabled !== false &&
              (options.slots?.searchTrigger ?? search)
            );
          },
        },
        baseProps: {
          get nav() {
            return options.nav;
          },
          get searchToggle() {
            return searchToggle();
          },
          get themeSwitch() {
            return themeSwitch();
          },
        },
      };
    },
  };
}

export function SkipToContent() {
  return (
    <a
      href="#nd-page"
      class={cn(
        buttonVariants({ variant: "secondary" }),
        "fixed top-2 start-2 z-50 rounded-lg px-3 shadow-lg not-focus-visible:sr-only",
      )}
    >
      {t("Skip to Content")}
    </a>
  );
}
