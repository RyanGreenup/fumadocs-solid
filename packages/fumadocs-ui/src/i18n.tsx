import type {
  I18nConfig,
  SingularTranslationsAPI,
  TranslationsAPI,
} from "fumadocs-core/i18n";

import type { I18nProviderProps } from "@/contexts/i18n";

export function i18nProvider(
  translations: SingularTranslationsAPI,
): I18nProviderProps;
export function i18nProvider<Languages extends string>(
  translations: TranslationsAPI<Languages>,
  lang?: NoInfer<Languages> | (string & {}),
): I18nProviderProps;

export function i18nProvider(
  translations: SingularTranslationsAPI | TranslationsAPI,
  lang?: string,
): I18nProviderProps {
  if (!("config" in translations)) return {};

  const { defaultLanguage, languages, hideLocale } = translations.config;
  return {
    locale: lang ?? defaultLanguage,
    defaultLanguage,
    hideLocale,
    locales: languages.map((code) => ({
      locale: code,
      name: translations.get(code).displayName ?? code,
    })),
  };
}

export interface I18nUIConfig<
  Languages extends string,
> extends I18nConfig<Languages> {
  provider: (locale?: Languages | (string & {})) => I18nProviderProps;
}

export function defineI18nUI<Languages extends string>(
  config: I18nConfig<Languages>,
  localeTranslations: Partial<Record<Languages, { displayName?: string }>> = {},
): I18nUIConfig<Languages> {
  return {
    ...config,
    provider(locale = config.defaultLanguage) {
      return {
        locale,
        defaultLanguage: config.defaultLanguage,
        hideLocale: config.hideLocale,
        locales: config.languages.map((code) => ({
          locale: code,
          name: localeTranslations[code as Languages]?.displayName ?? code,
        })),
      };
    },
  };
}
