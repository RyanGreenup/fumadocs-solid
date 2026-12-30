import type { JSX } from "@solidjs/web";
import type {
  Item as PageTreeItem,
  Folder as PageTreeFolder,
  Separator as PageTreeSeparator,
  Node as PageTreeNode,
} from "fumadocs-core/page-tree";
import type { Component, Accessor } from "solid-js";

import { createTreeController, Tree } from "@ui-sdk/solid/tree";
import {
  dynamicComponent,
  Show,
  For,
  createMemo,
  createSignal,
  untrack,
  onSettled,
} from "solid-js";

import { useTreePath, useTreeContext } from "@/contexts/tree";
import { usePathname } from "@/framework";
import { solidNode } from "@/utils/solid-node";
import { isActive } from "@/utils/urls";

import type {
  SidebarSeparator as BaseSeparator,
  SidebarFolder as BaseFolder,
  SidebarFolderLink as BaseFolderLink,
  SidebarFolderContent as BaseFolderContent,
  SidebarFolderTrigger as BaseFolderTrigger,
  SidebarItem as BaseItem,
  SidebarTreeHandle,
} from "./base";
import type { TreeIndex } from "./page-tree/data";

import { useSidebar, SidebarTreeContext } from "./base";
import { textOf, initialExpanded, indexTree } from "./page-tree/data";

interface SidebarPageTreeComponents {
  Item: Component<{ item: PageTreeItem }>;
  Folder: Component<{ item: PageTreeFolder; children: JSX.Element }>;
  Separator: Component<{ item: PageTreeSeparator }>;
}

interface InternalComponents {
  SidebarSeparator: typeof BaseSeparator;
  SidebarFolder: typeof BaseFolder;
  SidebarFolderLink: typeof BaseFolderLink;
  SidebarFolderContent: typeof BaseFolderContent;
  SidebarFolderTrigger: typeof BaseFolderTrigger;
  SidebarItem: typeof BaseItem;
}

/** What every node needs to render itself and the nodes below it. */
interface NodeContext {
  parts: InternalComponents;
  /** Replacements that the caller passed to the page tree. */
  custom: Partial<SidebarPageTreeComponents>;
  index: Accessor<TreeIndex>;
}

interface NodeProps<Node> {
  node: Node;
  context: NodeContext;
}

function SeparatorNode(props: NodeProps<PageTreeSeparator>): JSX.Element {
  const Separator = dynamicComponent(
    () => props.context.parts.SidebarSeparator,
  );
  return (
    <Show
      when={props.context.custom.Separator}
      keyed
      fallback={
        <Separator>
          {solidNode(props.node.icon)}
          {solidNode(props.node.name)}
        </Separator>
      }
    >
      {(Custom) => <Custom item={props.node} />}
    </Show>
  );
}

function PageNode(props: NodeProps<PageTreeItem>): JSX.Element {
  const pathname = usePathname();
  const Item = dynamicComponent(() => props.context.parts.SidebarItem);
  return (
    <Show
      when={props.context.custom.Item}
      keyed
      fallback={
        <Item
          value={props.context.index().values.get(props.node)}
          label={textOf(props.node.name)}
          href={props.node.url}
          external={props.node.external}
          active={isActive(props.node.url, pathname())}
          icon={solidNode(props.node.icon)}
        >
          {solidNode(props.node.name)}
        </Item>
      }
    >
      {(Custom) => <Custom item={props.node} />}
    </Show>
  );
}

function FolderName(props: NodeProps<PageTreeFolder>): JSX.Element {
  const pathname = usePathname();
  const Trigger = dynamicComponent(
    () => props.context.parts.SidebarFolderTrigger,
  );
  const FolderLink = dynamicComponent(
    () => props.context.parts.SidebarFolderLink,
  );
  return (
    <Show
      when={props.node.index}
      keyed
      fallback={
        <Trigger>
          {solidNode(props.node.icon)}
          {solidNode(props.node.name)}
        </Trigger>
      }
    >
      {(page) => (
        <FolderLink
          href={page.url}
          active={isActive(page.url, pathname())}
          external={page.external}
        >
          {solidNode(props.node.icon)}
          {solidNode(props.node.name)}
        </FolderLink>
      )}
    </Show>
  );
}

function FolderNode(props: NodeProps<PageTreeFolder>): JSX.Element {
  const Folder = dynamicComponent(() => props.context.parts.SidebarFolder);
  const Content = dynamicComponent(
    () => props.context.parts.SidebarFolderContent,
  );
  const children = (): JSX.Element => (
    <TreeNodes nodes={props.node.children} context={props.context} />
  );
  return (
    <Show
      when={props.context.custom.Folder}
      keyed
      fallback={
        <Folder
          value={props.context.index().values.get(props.node)}
          label={textOf(props.node.name)}
          collapsible={props.node.collapsible}
          active={useTreePath().includes(props.node)}
          defaultOpen={props.node.defaultOpen}
        >
          <FolderName {...props} />
          <Content>{children()}</Content>
        </Folder>
      }
    >
      {(Custom) => <Custom item={props.node}>{children()}</Custom>}
    </Show>
  );
}

function TreeNodes(props: {
  nodes: PageTreeNode[];
  context: NodeContext;
}): JSX.Element {
  return (
    <For each={props.nodes}>
      {(node) => {
        if (node.type === "separator") {
          return <SeparatorNode node={node} context={props.context} />;
        }
        return node.type === "folder" ? (
          <FolderNode node={node} context={props.context} />
        ) : (
          <PageNode node={node} context={props.context} />
        );
      }}
    </For>
  );
}

/** Registers the nodes inside it with the sidebar as one ui-sdk tree. */
function TreeRoot(props: {
  index: Accessor<TreeIndex>;
  children: JSX.Element;
}): JSX.Element {
  const tree = useTreeContext();
  const pathname = usePathname();
  const sidebar = useSidebar();
  const current = createMemo(() => {
    const path = pathname();
    return [...props.index().urls].find(([, url]) => isActive(url, path))?.[0];
  });
  const [expanded, setExpandedRaw] = createSignal<string[]>(
    untrack(() =>
      initialExpanded(props.index(), tree.root, {
        defaultOpenLevel: sidebar.defaultOpenLevel,
        pathname: pathname(),
      }),
    ),
  );
  const setExpanded = (next: string[]): void => {
    setExpandedRaw([...new Set([...props.index().pinned, ...next])]);
  };
  const controller = createTreeController();
  const handle: SidebarTreeHandle = {
    controller,
    items: () => props.index().items,
    expanded,
    setExpanded,
    current,
  };
  onSettled(() => sidebar.registerTree(handle));

  return (
    <Tree
      aria-label="Docs"
      mode="none"
      items={props.index().items}
      current={current()}
      expanded={expanded()}
      onExpandedChange={(next) => {
        setExpanded(next);
      }}
      controller={controller}
      class="contents"
    >
      <SidebarTreeContext value={handle}>{props.children}</SidebarTreeContext>
    </Tree>
  );
}

/** Creates the component that renders the page tree with a layout's sidebar parts. */
function createPageTreeRenderer(
  parts: InternalComponents,
): Component<Partial<SidebarPageTreeComponents>> {
  return function SidebarPageTree(custom): JSX.Element {
    const tree = useTreeContext();
    const index = createMemo(() => indexTree(tree.root));
    const context: NodeContext = { parts, custom, index };
    // Custom folders and items are not tree items, so they render as a plain list.
    const isPlain = untrack(() => Boolean(custom.Folder ?? custom.Item));
    const nodes = (): JSX.Element => (
      <TreeNodes nodes={tree.root.children} context={context} />
    );
    return (
      <Show
        when={isPlain}
        fallback={<TreeRoot index={index}>{nodes()}</TreeRoot>}
      >
        {nodes()}
      </Show>
    );
  };
}

export type { SidebarPageTreeComponents };
export { createPageTreeRenderer };
