export interface TextOptions {
  /** context for whoever reads the source, never shown */
  note?: string;
  /** values for the `{name}` placeholders in the text */
  variables?: Record<string, string>;
}

/**
 * Returns `text` with its `{name}` placeholders filled in. The UI is English
 * only, so this replaces a translation lookup.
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
