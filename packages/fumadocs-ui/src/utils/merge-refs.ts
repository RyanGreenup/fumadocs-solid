import type { JSX } from "@solidjs/web";

export function mergeRefs<T extends Element>(
  ...refs: JSX.Ref<T>[]
): JSX.RefCallback<T> {
  return (element) => {
    function assign(ref: JSX.Ref<T>) {
      if (Array.isArray(ref)) ref.forEach(assign);
      else if (typeof ref === "function") ref(element);
    }
    refs.forEach(assign);
  };
}
