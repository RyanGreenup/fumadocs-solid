import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";

import { For, createMemo, createSignal } from "solid-js";

import type { Column, RowData } from "./features";

import { DebouncedInput } from "./debounced-input";
import { truncateStyle } from "./inline-styles";
import { Button } from "./ui/button";

interface ChecklistEntry {
  count: number;
  value: string;
}

interface ChecklistState {
  apply: () => void;
  isAllVisibleChecked: Accessor<boolean>;
  isChecked: (value: string) => boolean;
  setSearch: (query: string) => void;
  toggle: (value: string) => void;
  toggleAllVisible: () => void;
  visible: Accessor<ChecklistEntry[]>;
}

interface ChecklistFilterProps<T extends RowData> {
  column: Column<T>;
  /** Called after Apply or Clear, to close the popover. */
  onDone: () => void;
}

const SEARCH_DEBOUNCE_MS = 150;
const CHECKBOX_CLASS = "accent-fd-primary size-4 shrink-0";
const OPTION_CLASS =
  "hover:bg-fd-accent hover:text-fd-accent-foreground flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1";

function facetEntries<T extends RowData>(column: Column<T>): ChecklistEntry[] {
  return [...column.getFacetedUniqueValues()]
    .map(([value, count]) => ({ count, value: String(value) }))
    .toSorted((first, second) =>
      first.value.localeCompare(second.value, undefined, { numeric: true }),
    );
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((entry) => typeof entry === "string")
  );
}

function withToggled(
  values: ReadonlySet<string>,
  toggled: readonly string[],
  shouldCheck: boolean,
): Set<string> {
  const next = new Set(values);
  for (const value of toggled) {
    if (shouldCheck) {
      next.add(value);
    } else {
      next.delete(value);
    }
  }
  return next;
}

// The selection is staged here and reaches the column only on Apply
function createChecklistState<T extends RowData>(
  column: Accessor<Column<T>>,
): ChecklistState {
  const all = createMemo(() => facetEntries(column()));
  // The filter mounts fresh each time the popover opens. The staged
  // selection starts from the committed filter; after the first edit, later
  // changes of the committed filter do not overwrite the edits in progress.
  const seed = createMemo<ReadonlySet<string>>(() => {
    const committed: unknown = column().getFilterValue();
    return new Set(
      isStringArray(committed) ? committed : all().map((entry) => entry.value),
    );
  });
  const [edited, setEdited] = createSignal<ReadonlySet<string>>();
  const pending = (): ReadonlySet<string> => edited() ?? seed();
  const setPending = (
    update: (previous: ReadonlySet<string>) => ReadonlySet<string>,
  ): void => {
    setEdited((previous) => update(previous ?? seed()));
  };
  const [search, setSearch] = createSignal("");
  const visible = createMemo(() => {
    const query = search().trim().toLowerCase();
    return all().filter((entry) => entry.value.toLowerCase().includes(query));
  });
  const isAllVisibleChecked = createMemo(
    () =>
      visible().length > 0 &&
      visible().every((entry) => pending().has(entry.value)),
  );
  return {
    apply: () => {
      // Every value selected means no filter at all
      const isEverything = pending().size === all().length;
      column().setFilterValue(isEverything ? undefined : [...pending()]);
    },
    isAllVisibleChecked,
    isChecked: (value) => pending().has(value),
    setSearch: (query) => {
      setSearch(query);
    },
    toggle: (value) => {
      setPending((previous) =>
        withToggled(previous, [value], !previous.has(value)),
      );
    },
    toggleAllVisible: () => {
      const shouldCheck = !isAllVisibleChecked();
      const values = visible().map((entry) => entry.value);
      setPending((previous) => withToggled(previous, values, shouldCheck));
    },
    visible,
  };
}

/**
 * Searchable checkbox list of the unique values in a column. The selection
 * is staged and takes effect on Apply.
 */
function ChecklistFilter<T extends RowData>(
  props: ChecklistFilterProps<T>,
): JSX.Element {
  const state = createChecklistState(() => props.column);
  return (
    <>
      <DebouncedInput
        aria-label="Search values"
        debounceMs={SEARCH_DEBOUNCE_MS}
        placeholder="Search values..."
        type="search"
        value=""
        onValueChange={state.setSearch}
      />
      <label class={`${OPTION_CLASS} font-medium`}>
        <input
          checked={state.isAllVisibleChecked()}
          class={CHECKBOX_CLASS}
          type="checkbox"
          onChange={state.toggleAllVisible}
        />
        (Select all)
      </label>
      <ul
        class="m-0 max-h-64 list-none overflow-auto p-0"
        data-slot="datatable-filter-list"
      >
        <For each={state.visible()}>
          {(entry) => (
            <li>
              <label class={OPTION_CLASS}>
                <input
                  checked={state.isChecked(entry.value)}
                  class={CHECKBOX_CLASS}
                  type="checkbox"
                  onChange={() => {
                    state.toggle(entry.value);
                  }}
                />
                <span class="min-w-0 flex-1" style={truncateStyle}>
                  {entry.value}
                </span>
                <span class="text-fd-muted-foreground text-xs tabular-nums">
                  {entry.count}
                </span>
              </label>
            </li>
          )}
        </For>
      </ul>
      <div class="flex justify-end gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            props.column.setFilterValue(undefined);
            props.onDone();
          }}
        >
          Clear
        </Button>
        <Button
          size="sm"
          onClick={() => {
            state.apply();
            props.onDone();
          }}
        >
          Apply
        </Button>
      </div>
    </>
  );
}

export { ChecklistFilter };
