/**
 * The picked props: a key with a default is always present, the others keep
 * the type they have on the props.
 */
export type PickedWithDefaults<Props, Key extends keyof Props, Defaults> = Pick<
  Props,
  Exclude<Key, keyof Defaults>
> & {
  [Name in Key & keyof Defaults]-?:
    | Exclude<Props[Name], undefined>
    | Defaults[Name];
};

/**
 * Picks props by name. A prop that is `undefined` reads as its default.
 *
 * `merge(defaults, props)` is not used for this: there, a prop passed as
 * `undefined` replaces the default. Each key is a getter, so a read in a
 * memo or an effect still tracks the prop.
 *
 * @param props - The component props
 * @param keys - The props to pick
 * @param defaults - The values for the picked props that are not given
 * @returns An object with one reactive getter for each key
 */
export function pickWithDefaults<
  Props extends object,
  Key extends keyof Props,
  Defaults extends object,
>(
  props: Props,
  keys: readonly Key[],
  defaults: Defaults,
): PickedWithDefaults<Props, Key, Defaults> {
  const picked = {};
  for (const key of keys) {
    Object.defineProperty(picked, key, {
      enumerable: true,
      get: (): unknown => {
        const value: unknown = props[key];
        if (value !== undefined) {
          return value;
        }
        const fallback: unknown = Reflect.get(defaults, key);
        return fallback;
      },
    });
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the getters are defined key by key at run time, which no mapped type can be checked against; each one returns the type the mapped type gives its key
  return picked as PickedWithDefaults<Props, Key, Defaults>;
}
