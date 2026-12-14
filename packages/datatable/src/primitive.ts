type Primitive = bigint | boolean | number | string;

/**
 * Tell whether a value prints as itself with `String()`.
 * @param value - Any value.
 * @returns True for a string, number, boolean or bigint.
 */
function isPrimitive(value: unknown): value is Primitive {
  return ["bigint", "boolean", "number", "string"].includes(typeof value);
}

export { isPrimitive };
