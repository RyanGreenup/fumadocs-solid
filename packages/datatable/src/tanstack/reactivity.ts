import type { Updater } from "@tanstack/table-core";
import type {
  TableAtomOptions,
  TableReactivityBindings,
} from "@tanstack/table-core/reactivity";
import type { Owner } from "solid-js";

import { functionalUpdate } from "@tanstack/table-core";
import {
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  getObserver,
  runWithOwner,
  untrack,
} from "solid-js";

interface Subscription {
  unsubscribe: () => void;
}
type Listener<T> = (value: T) => void;
type Observer<T> = Listener<T> | { next?: Listener<T> };

interface AtomReaders<T> {
  get: () => T;
  subscribe: (observer: Observer<T>) => Subscription;
}

const NOT_COMPUTED = Symbol("not computed");

const isTracked = (): boolean => getObserver() !== null;

const signalName = <T>(
  options: TableAtomOptions<T> | undefined,
): { name?: string } =>
  options === undefined ? {} : { name: options.debugName };

// Like a TanStack Store atom, a subscription reports changes only, not the
// value at subscribe time. It ends with the owner or on `unsubscribe`.
const subscribeUnderOwner =
  <T>(read: () => T, owner: Owner | null) =>
  (observer: Observer<T>): Subscription => {
    const notify = typeof observer === "function" ? observer : observer.next;
    const dispose = runWithOwner(owner, () =>
      createRoot((disposeRoot) => {
        createEffect(
          read,
          (value) => {
            notify?.(value);
          },
          { defer: true },
        );
        return disposeRoot;
      }),
    );
    return {
      unsubscribe: () => {
        dispose?.();
      },
    };
  };

const createAtom = <T, TMembers extends object>(
  read: () => T,
  owner: Owner | null,
  members: TMembers,
): (() => T) & AtomReaders<T> & TMembers =>
  Object.assign(
    read,
    { get: read, subscribe: subscribeUnderOwner(read, owner) },
    members,
  );

/**
 * Atoms hold plain values, so table-core reads its own writes before Solid
 * flushes them. Signals only tell tracked readers to run again.
 */
function solidReactivity(owner: Owner | null): TableReactivityBindings {
  const subscriptions = new Set<Subscription>();
  return {
    addSubscription: (subscription) => {
      subscriptions.add(subscription);
    },
    batch: (run) => {
      run();
    },
    createOptionsStore: true,
    createReadonlyAtom: (compute, options) => {
      type Value = ReturnType<typeof compute>;
      const isEqual = options?.compare ?? Object.is;
      const valueAtLastFlush = createMemo(compute, {
        equals: isEqual,
        ...signalName(options),
      });
      let latest: Value | typeof NOT_COMPUTED = NOT_COMPUTED;
      // Keeps the previous object while the new one is equal to it, so
      // untracked readers get stable references, as memo readers do
      const computeNow = (): Value => {
        const value = untrack(compute);
        if (latest !== NOT_COMPUTED && isEqual(latest, value)) {
          return latest;
        }
        latest = value;
        return value;
      };
      return createAtom(
        (): Value => (isTracked() ? valueAtLastFlush() : computeNow()),
        owner,
        {},
      );
    },
    createWritableAtom: (initialValue, options) => {
      type Value = typeof initialValue;
      const isEqual = options?.compare ?? Object.is;
      let current = initialValue;
      const [writeCount, setWriteCount] = createSignal(0, {
        ...signalName(options),
        ownedWrite: true,
      });
      return createAtom(
        (): Value => {
          if (isTracked()) {
            writeCount();
          }
          return current;
        },
        owner,
        {
          set: (updater: Updater<Value>) => {
            const next = functionalUpdate(updater, current);
            if (isEqual(current, next)) {
              return;
            }
            current = next;
            setWriteCount((count) => count + 1);
          },
        },
      );
    },
    schedule: (run) => {
      queueMicrotask(run);
    },
    unmount: () => {
      for (const subscription of subscriptions) {
        subscription.unsubscribe();
      }
      subscriptions.clear();
    },
    untrack,
    wrapExternalAtoms: true,
  };
}

export { solidReactivity };
