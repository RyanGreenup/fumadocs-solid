import type { ComponentProps, JSX } from "@solidjs/web";

import {
  createContext,
  createMemo,
  For,
  omit,
  onCleanup,
  Show,
  useContext,
} from "solid-js";

import { cn } from "@/utils/cn";

import type { TabsProps as UnstyledTabsProps } from "./ui/tabs";

import {
  TabsList as UnstyledTabsList,
  TabsTrigger as UnstyledTabsTrigger,
  Tabs as UnstyledTabs,
  TabsContent as UnstyledTabsContent,
} from "./ui/tabs";

interface TabsProps extends Omit<UnstyledTabsProps, "value" | "onValueChange"> {
  /** Generate tab triggers and infer panel values from these labels. */
  items?: string[];
  /** Initial item index, unless defaultValue is given. */
  defaultIndex?: number;
  label?: JSX.Element;
}

const TabsContext = createContext<{
  items?: string[];
  collection: TabProps[];
}>();

/** The styled row of tabs. */
function TabsList(props: ComponentProps<typeof UnstyledTabsList>): JSX.Element {
  return (
    <UnstyledTabsList
      {...props}
      class={(state) =>
        cn(
          "flex gap-3.5 text-fd-secondary-foreground overflow-x-auto px-4 not-prose",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** A styled tab. */
function TabsTrigger(
  props: ComponentProps<typeof UnstyledTabsTrigger>,
): JSX.Element {
  return (
    <UnstyledTabsTrigger
      {...props}
      class={(state) =>
        cn(
          "inline-flex items-center gap-2 whitespace-nowrap text-fd-muted-foreground border-b border-transparent py-2 text-sm font-medium transition-colors [&_svg]:size-4 hover:text-fd-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-selected:border-fd-primary data-selected:text-fd-primary",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

/** Tabs in a frame. Pass `items` to generate the tabs from labels. */
function Tabs(props: TabsProps): JSX.Element {
  const context = {
    get items() {
      return props.items;
    },
    collection: [] as TabProps[],
  };
  const label = createMemo(() => props.label, { lazy: true });
  const name = (): string => {
    const value = label();
    return typeof value === "string" ? value : "Tabs";
  };
  const defaultValue = (): string | null | undefined => {
    if (props.defaultValue !== undefined) {
      return props.defaultValue;
    }
    const item = props.items?.[props.defaultIndex ?? 0];
    return item === undefined ? undefined : escapeValue(item);
  };

  const rest = omit(props, "items", "label", "defaultIndex", "children");
  return (
    <UnstyledTabs
      {...rest}
      class={(state) =>
        cn(
          "flex flex-col overflow-hidden rounded-xl border bg-fd-secondary my-4",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
      defaultValue={defaultValue()}
    >
      <Show when={props.items}>
        <TabsList aria-label={name()}>
          <Show when={label()}>
            {(content) => (
              <span class="text-sm font-medium my-auto me-auto">
                {content()}
              </span>
            )}
          </Show>
          <For each={props.items}>
            {(item) => (
              <TabsTrigger value={escapeValue(item)}>{item}</TabsTrigger>
            )}
          </For>
        </TabsList>
      </Show>
      <TabsContext value={context}>{props.children}</TabsContext>
    </UnstyledTabs>
  );
}

interface TabProps extends Omit<
  ComponentProps<typeof UnstyledTabsContent>,
  "value"
> {
  /** Defaults to the corresponding label in items. */
  value?: string;
}

/** The panel of one item of `<Tabs items />`. */
function Tab(props: TabProps): JSX.Element {
  const context = useContext(TabsContext);
  // Register in render order so the same panel is selected during SSR and hydration.
  context.collection.push(props);
  onCleanup(() => {
    context.collection.splice(context.collection.indexOf(props), 1);
  });
  const value = createMemo(() => {
    const resolved =
      props.value ?? context.items?.[context.collection.indexOf(props)];
    if (resolved === undefined || resolved === "") {
      throw new Error(
        "Pass a value to Tab or supply a matching label in Tabs items.",
      );
    }
    return escapeValue(resolved);
  });
  return <TabsContent {...props} value={value()} />;
}

/** A styled panel, shown while its tab is selected. */
function TabsContent(
  props: ComponentProps<typeof UnstyledTabsContent>,
): JSX.Element {
  return (
    <UnstyledTabsContent
      {...props}
      class={(state) =>
        cn(
          "p-4 text-[0.9375rem] bg-fd-background rounded-xl outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fd-ring prose-no-margin [&[hidden]:not([hidden='until-found'])]:hidden [&>figure:only-child]:-m-4 [&>figure:only-child]:border-none",
          typeof props.class === "function" ? props.class(state) : props.class,
        )
      }
    />
  );
}

function escapeValue(value: string): string {
  return value.toLowerCase().replaceAll(/\s+/gu, "-");
}

export type { TabsProps, TabProps };
export { TabsList, TabsTrigger, Tabs, Tab, TabsContent };
