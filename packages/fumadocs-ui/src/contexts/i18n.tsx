import type { JSX } from "@solidjs/web";
import type { I18nConfig } from "fumadocs-core/i18n";

import { createContext, useContext } from "solid-js";

import { usePathname, useRouter } from "@/framework";

interface LocaleItem {
  name: string;
  locale: string;
}

interface LocaleContextType {
  locale?: string;
  onChange?: (value: string) => void;
  locales?: LocaleItem[];
}

const LocaleContext = createContext<LocaleContextType>({});

/** Reads the current locale, the available ones and the change handler. */
function useI18n(): LocaleContextType {
  return useContext(LocaleContext);
}

interface I18nProviderProps extends Partial<
  Pick<I18nConfig, "defaultLanguage" | "hideLocale">
> {
  locale?: string;
  onLocaleChange?: (value: string) => void;
  locales?: LocaleItem[];
  children?: JSX.Element;
}

/**
 * Provides the locale, and changes it by rewriting the URL prefix by default.
 */
function I18nProvider(props: I18nProviderProps): JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const context: LocaleContextType = {
    get locale() {
      return props.locale;
    },
    get locales() {
      return props.locales;
    },
    onChange(value) {
      if (props.onLocaleChange) {
        props.onLocaleChange(value);
        return;
      }
      const { hideLocale = "never", defaultLanguage, locale } = props;
      let path = pathname();
      if (
        hideLocale === "never" ||
        (hideLocale === "default-locale" && locale !== defaultLanguage)
      ) {
        const end = path.indexOf("/", 1);
        path = end === -1 ? "/" : path.slice(end);
      }
      // With `always`, middleware reads the prefix before redirecting.
      if (hideLocale !== "default-locale" || value !== defaultLanguage) {
        path = `/${value}${path === "/" ? "" : path}`;
      }
      router.push(path);
    },
  };
  return <LocaleContext value={context}>{props.children}</LocaleContext>;
}

export type { LocaleItem, I18nProviderProps };
export { useI18n, I18nProvider };
