export interface TextOptions {
  /** Source context that is never shown. */
  note?: string;
  /** Values for `{name}` placeholders. */
  variables?: Record<string, string>;
}

/**
 * Replace `{name}` placeholders in `text`.
 *
 * The UI is English only, so this replaces a translation lookup.
 * Placeholders without a matching variable remain unchanged.
 */
export function t(text: string, options?: TextOptions): string {
  const variables = options?.variables;
  if (!variables) {
    return text;
  }
  return text.replaceAll(/\{(?<name>\w+)\}/gu, (match, name: string) =>
    Object.hasOwn(variables, name) ? variables[name] : match,
  );
}
