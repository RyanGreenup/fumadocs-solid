import type { ComponentProps, JSX } from "@solidjs/web";
import type { VariantProps } from "class-variance-authority";

import { For, omit } from "solid-js";

import type { LocaleItem } from "@/contexts/i18n";

import { buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useI18n } from "@/contexts/i18n";
import { cn } from "@/utils/cn";
import { definedStyle } from "@/utils/defined-style";
import { t } from "@/utils/t";

export interface LanguageSelectProps extends ComponentProps<"button"> {
  variant?: VariantProps<typeof buttonVariants>["variant"];
}

/** The button that lists the languages of the site. */
export function LanguageSelect(props: LanguageSelectProps): JSX.Element {
  const context = useI18n();
  const chooseLanguage = t("Choose a language");
  const locales = (): LocaleItem[] => {
    if (!context.locales) {
      throw new Error("Missing `<I18nProvider />`");
    }
    return context.locales;
  };

  const rest = omit(props, "variant", "class", "children");
  return (
    <Popover>
      <PopoverTrigger
        {...rest}
        style={definedStyle(props.style)}
        disabled={props.disabled === "" || props.disabled}
        class={cn(
          buttonVariants({ variant: props.variant ?? "ghost" }),
          "gap-1.5 p-1.5 data-open:bg-fd-accent",
          props.class,
        )}
      >
        {props.children}
        <span class="sr-only">{chooseLanguage}</span>
      </PopoverTrigger>
      <PopoverContent
        class="flex flex-col gap-0.5 p-1"
        aria-label={chooseLanguage}
      >
        <p class="p-2 text-xs font-medium text-fd-muted-foreground">
          {chooseLanguage}
        </p>
        <For each={locales()}>
          {(item) => (
            <PopoverClose
              lang={item.locale}
              class={cn(
                "px-2 py-1.5 text-start text-sm rounded-lg transition-colors",
                item.locale === context.locale
                  ? "bg-fd-primary/10 text-fd-primary"
                  : "text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground",
              )}
              onClick={() => context.onChange?.(item.locale)}
            >
              {item.name}
            </PopoverClose>
          )}
        </For>
      </PopoverContent>
    </Popover>
  );
}

export type LanguageSelectTextProps = ComponentProps<"span">;

/** The name of the current language. */
export function LanguageSelectText(
  props: LanguageSelectTextProps,
): JSX.Element {
  const context = useI18n();
  return (
    <span lang={context.locale} {...props}>
      {context.locales?.find((item) => item.locale === context.locale)?.name}
    </span>
  );
}
