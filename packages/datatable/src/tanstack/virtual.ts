import type { PartialKeys, VirtualizerOptions } from "@tanstack/virtual-core";

import {
  elementScroll,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
} from "@tanstack/virtual-core";
import {
  createEffect,
  createSignal,
  createStore,
  onSettled,
  reconcile,
  untrack,
} from "solid-js";

/** Options for {@link createVirtualizer}. Pass getters for values that change. */
type CreateVirtualizerOptions<
  TScrollElement extends Element,
  TItemElement extends Element,
> = PartialKeys<
  VirtualizerOptions<TScrollElement, TItemElement>,
  "observeElementOffset" | "observeElementRect" | "scrollToFn"
>;

const remeasure = <
  TScrollElement extends Element,
  TItemElement extends Element,
>(
  virtualizer: Virtualizer<TScrollElement, TItemElement>,
): void => {
  // oxlint-disable-next-line no-underscore-dangle -- `_willUpdate` is the name virtual-core gives the hook its adapters call.
  virtualizer._willUpdate();
};

const startObservers = <
  TScrollElement extends Element,
  TItemElement extends Element,
>(
  virtualizer: Virtualizer<TScrollElement, TItemElement>,
): (() => void) =>
  // oxlint-disable-next-line no-underscore-dangle -- `_didMount` is the name virtual-core gives the hook its adapters call.
  virtualizer._didMount();

// The spread reads every option, so a tracked caller reruns when one changes
const withElementDefaults = <
  TScrollElement extends Element,
  TItemElement extends Element,
>(
  options: CreateVirtualizerOptions<TScrollElement, TItemElement>,
): VirtualizerOptions<TScrollElement, TItemElement> => ({
  observeElementOffset,
  observeElementRect,
  scrollToFn: elementScroll,
  ...options,
});

/**
 * Stands in for `@tanstack/solid-virtual` until it supports Solid 2. Only
 * `getVirtualItems` and `getTotalSize` are reactive reads.
 */
function createVirtualizer<
  TScrollElement extends Element,
  TItemElement extends Element,
>(
  options: CreateVirtualizerOptions<TScrollElement, TItemElement>,
): Virtualizer<TScrollElement, TItemElement> {
  type Options = VirtualizerOptions<TScrollElement, TItemElement>;

  // Untracked, so that creation does not subscribe the caller
  const initialOptions = untrack(() => withElementDefaults(options));
  const instance = new Virtualizer<TScrollElement, TItemElement>(
    initialOptions,
  );
  const [virtualItems, setVirtualItems] = createStore(
    instance.getVirtualItems(),
  );
  const [totalSize, setTotalSize] = createSignal(instance.getTotalSize());

  const publishMeasurements = (): void => {
    const items = instance.getVirtualItems();
    setVirtualItems((draft) => {
      reconcile(items, "index")(draft);
    });
    setTotalSize(instance.getTotalSize());
  };

  const publishingOnChange = (complete: Options): Options => ({
    ...complete,
    onChange: (changed, isSync) => {
      remeasure(changed);
      publishMeasurements();
      complete.onChange?.(changed, isSync);
    },
  });

  instance.setOptions(publishingOnChange(initialOptions));

  // Option functions such as `getScrollElement` may read signals. The work
  // below runs untracked, so only `readTrackedOptions` subscribes to them.
  onSettled(() =>
    untrack(() => {
      const stopObservers = startObservers(instance);
      remeasure(instance);
      publishMeasurements();
      return stopObservers;
    }),
  );

  const readTrackedOptions = (): Options => {
    const complete = withElementDefaults(options);
    // Tracked so that a scroll element that arrives later is measured
    complete.getScrollElement();
    return complete;
  };

  createEffect(readTrackedOptions, (complete) => {
    untrack(() => {
      instance.setOptions(publishingOnChange(complete));
      remeasure(instance);
      publishMeasurements();
    });
  });

  return new Proxy(instance, {
    get(target, property) {
      if (property === "getVirtualItems") {
        return () => virtualItems;
      }
      if (property === "getTotalSize") {
        return totalSize;
      }
      return Reflect.get(target, property) as unknown;
    },
  });
}

export * from "@tanstack/virtual-core";
export { createVirtualizer };
export type { CreateVirtualizerOptions };
