import type { JSX } from "@solidjs/web";

import { For, Show } from "solid-js";

import type { FlamegraphState } from "./create-flamegraph-state";
import type { BarTarget, ContextMenuButton } from "./types";

import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
} from "./ui/menu";

interface FlamegraphMenuProps {
  state: FlamegraphState;
  /** The caller's own entries for a bar. */
  getExtraButtons: (target: Readonly<BarTarget>) => ContextMenuButton[];
}

const ignoreRefusal = (): void => {
  // The browser may refuse clipboard access. There is nothing to fall back to
};

// A select handler returns nothing, so there is no caller to await the copy
const copyText = (text: string): void => {
  // oxlint-disable-next-line promise/prefer-await-to-then -- see above
  navigator.clipboard.writeText(text).catch(ignoreRefusal);
};

/**
 * The grouping entries of the menu: expand or collapse the bar's own group,
 * and every group.
 *
 * @param props - The flame graph state and the bar the menu is open for.
 * @returns The entries.
 */
const GroupingItems = (props: {
  state: FlamegraphState;
  target: BarTarget;
}): JSX.Element => {
  const pane = (): FlamegraphState["pane"] => props.state.pane;
  const map = (): ReturnType<FlamegraphState["pane"]["collapsedMap"]> =>
    pane().collapsedMap();
  const group = (): ReturnType<ReturnType<typeof map>["get"]> =>
    map().get(props.target.item);
  const hasCollapsed = (): boolean =>
    map()
      .values()
      .some((config) => config.collapsed);
  const hasExpanded = (): boolean =>
    map()
      .values()
      .some((config) => !config.collapsed);
  return (
    <MenuGroup>
      <MenuGroupLabel>Grouping</MenuGroupLabel>
      <Show when={group()}>
        {(config) => (
          <MenuItem
            value="toggle-group"
            onSelect={() => {
              pane().setCollapsedMap(
                map().setCollapsedStatus(
                  props.target.item,
                  !config().collapsed,
                ),
              );
            }}
          >
            {config().collapsed ? "Expand group" : "Collapse group"}
          </MenuItem>
        )}
      </Show>
      <Show when={hasCollapsed()}>
        <MenuItem
          value="expand-all"
          onSelect={() => {
            pane().setCollapsedMap(map().setAllCollapsedStatus(false));
          }}
        >
          Expand all groups
        </MenuItem>
      </Show>
      <Show when={hasExpanded()}>
        <MenuItem
          value="collapse-all"
          onSelect={() => {
            pane().setCollapsedMap(map().setAllCollapsedStatus(true));
          }}
        >
          Collapse all groups
        </MenuItem>
      </Show>
    </MenuGroup>
  );
};

/**
 * The entries of the menu of one bar.
 *
 * @param props - The flame graph state, the bar and the caller's entries.
 * @returns The entries.
 */
const MenuItems = (
  props: FlamegraphMenuProps & { target: BarTarget },
): JSX.Element => {
  // Collapsing is not supported in the sandwich view
  const canGroup = (): boolean =>
    props.state.pane.isCollapsing() &&
    props.state.sandwichItem() === undefined &&
    props.state.pane.collapsedMap().size() > 0;
  return (
    <>
      <MenuItem
        value="focus"
        onSelect={() => {
          props.state.pane.focus(props.target);
        }}
      >
        Focus block
      </MenuItem>
      <MenuItem
        value="copy"
        onSelect={() => {
          copyText(props.target.label);
        }}
      >
        Copy function name
      </MenuItem>
      <MenuItem
        value="sandwich"
        onSelect={() => {
          props.state.setSandwichItem(props.target.label);
        }}
      >
        Sandwich view
      </MenuItem>
      <For each={props.getExtraButtons(props.target)}>
        {(button, index) => (
          <MenuItem value={`extra-${index()}`} onSelect={button.onClick}>
            {button.label}
          </MenuItem>
        )}
      </For>
      <Show when={canGroup()}>
        <MenuSeparator />
        <GroupingItems state={props.state} target={props.target} />
      </Show>
    </>
  );
};

/**
 * The context menu of a bar. It opens at the pointer, since a bar on a
 * canvas is not an element a menu could be anchored to.
 *
 * @param props - The flame graph state and the caller's entries.
 * @returns The menu.
 */
const FlamegraphMenu = (props: FlamegraphMenuProps): JSX.Element => {
  const point = (): { x: number; y: number } | null => {
    const target = props.state.menuTarget();
    // The anchor prop takes null, not undefined, for "no anchor"
    // oxlint-disable-next-line unicorn/no-null
    return target === undefined ? null : { x: target.x, y: target.y };
  };
  return (
    <Menu
      open={props.state.isMenuOpen()}
      onOpenChange={(open) => {
        if (!open) {
          props.state.closeMenu();
        }
      }}
    >
      <MenuContent
        align="start"
        anchor={point()}
        aria-label="Bar actions"
        finalFocus="none"
        side="bottom"
      >
        <Show when={props.state.menuTarget()}>
          {(target) => (
            <MenuItems
              getExtraButtons={props.getExtraButtons}
              state={props.state}
              target={target()}
            />
          )}
        </Show>
      </MenuContent>
    </Menu>
  );
};

export { FlamegraphMenu };
