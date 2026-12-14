/** The same props with every `undefined` value left out. */
type DefinedProps<Props extends object> = {
  [Key in keyof Props]?: Exclude<Props[Key], undefined>;
};

/**
 * Drops the keys whose value is `undefined`, so the result can be spread
 * into a component whose optional props do not accept `undefined`.
 *
 * Spread the call itself (`{...definedProps({ ... })}`): Solid then re-reads
 * the object when a value it was built from changes.
 */
function definedProps<Props extends object>(props: Props): DefinedProps<Props> {
  const defined = Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  );
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Object.fromEntries loses the key types; the entries are exactly the defined ones of `props`
  return defined as DefinedProps<Props>;
}

export { definedProps };
export type { DefinedProps };
