/** Returns a value that must exist, or throws an error that names what is missing. */
export function present<T>(value: T | null | undefined, name: string): T {
  if (value === null || value === undefined) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}
