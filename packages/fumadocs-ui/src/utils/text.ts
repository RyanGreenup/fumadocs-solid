/** Treats an empty, `false` or `null` attribute like a missing one. */
export function nonEmpty(
  value: string | false | null | undefined,
): string | undefined {
  return value === false || value === null || value === "" ? undefined : value;
}
