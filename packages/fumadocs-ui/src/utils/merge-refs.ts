import type { JSX } from "@solidjs/web";

/** Combines refs into one callback that assigns the element to each. */
export function mergeRefs<T extends Element>(
  ...refs: JSX.Ref<T>[]
): JSX.RefCallback<T> {
  return (element) => {
    function assign(ref: JSX.Ref<T>): void {
      if (Array.isArray(ref)) {
        for (const inner of ref) {
          assign(inner);
        }
      } else if (typeof ref === "function") {
        ref(element);
      }
    }
    for (const ref of refs) {
      assign(ref);
    }
  };
}
