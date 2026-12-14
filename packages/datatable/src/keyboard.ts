/** Every nameable datatable action; use it for validation and for listing in a UI. */
const DATATABLE_ACTIONS = [
  "moveDown",
  "moveUp",
  "moveFirst",
  "moveLast",
  "pageDown",
  "pageUp",
  "select",
  "clear",
] as const;

type DatatableAction = (typeof DATATABLE_ACTIONS)[number];

/** Map from key descriptor (`"ArrowDown"`, `"Ctrl+Shift+A"`) to action. */
type DatatableKeymap = Readonly<Record<string, DatatableAction>>;

type ModifierState = Pick<
  KeyboardEvent,
  "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey"
>;

/**
 * Build a key descriptor from a keyboard event.
 *
 * The format is the held modifiers in alphabetical order, then the key, all
 * joined with `+`: `"ArrowDown"`, `"Shift+Tab"`, `"Ctrl+Shift+A"`.
 * @param event - The keyboard event, or any object with its key fields.
 * @returns The descriptor to look up in a keymap.
 */
function keyDescriptor(event: ModifierState): string {
  const modifiers = [
    ["Alt", event.altKey],
    ["Ctrl", event.ctrlKey],
    ["Meta", event.metaKey],
    ["Shift", event.shiftKey],
  ] as const;
  const held = modifiers.filter(([, isHeld]) => isHeld).map(([name]) => name);
  return [...held, event.key].join("+");
}

const DEFAULT_DATATABLE_KEYMAP: DatatableKeymap = {
  " ": "select",
  ArrowDown: "moveDown",
  ArrowUp: "moveUp",
  End: "moveLast",
  Enter: "select",
  Escape: "clear",
  Home: "moveFirst",
  PageDown: "pageDown",
  PageUp: "pageUp",
};

export {
  DATATABLE_ACTIONS,
  DEFAULT_DATATABLE_KEYMAP,
  keyDescriptor,
  type DatatableAction,
  type DatatableKeymap,
};
