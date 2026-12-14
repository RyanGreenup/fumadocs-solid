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

export function useI18n() {
  return useContext(LocaleContext);
}

export interface I18nProviderProps extends Partial<
  Pick<I18nConfig, "defaultLanguage" | "hideLocale">
> {
  locale?: string;
  onLocaleChange?: (value: string) => void;
  locales?: LocaleItem[];
  children?: JSX.Element;
}

export function I18nProvider(props: I18nProviderProps) {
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
      if (props.onLocaleChange) return props.onLocaleChange(value);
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
