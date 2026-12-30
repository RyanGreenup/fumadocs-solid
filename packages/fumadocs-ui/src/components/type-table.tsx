import type { ComponentProps, JSX } from "@solidjs/web";

import { ChevronDown } from "@lucide/solid";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  Show,
} from "solid-js";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Link } from "@/framework";
import { cn } from "@/utils/cn";
import { t } from "@/utils/t";
import { nonEmpty } from "@/utils/text";
import { getHash } from "@/utils/urls";

interface ParameterNode {
  name: string;
  description: JSX.Element;
}

interface TypeNode {
  description?: JSX.Element;
  /** Short type signature shown in the trigger. */
  type: JSX.Element;
  /** Full signature shown when expanded. */
  typeDescription?: JSX.Element;
  typeDescriptionLink?: string;
  default?: JSX.Element;
  required?: boolean;
  deprecated?: boolean;
  parameters?: ParameterNode[];
  returns?: JSX.Element;
}

const fieldClass = "text-fd-muted-foreground not-prose pe-2";

/** A table of properties. Each row opens to show its full description. */
function TypeTable(
  props: { type: Record<string, TypeNode> } & ComponentProps<"div">,
): JSX.Element {
  const rest = omit(props, "type", "children");
  return (
    <div
      {...rest}
      class={cn(
        "@container flex flex-col p-1 bg-fd-card text-fd-card-foreground rounded-2xl border my-6 text-sm overflow-hidden",
        props.class,
      )}
    >
      <div class="flex font-medium items-center px-3 py-1 not-prose text-fd-muted-foreground">
        <p class="w-1/4">{t("Prop")}</p>
        <p class="@max-xl:hidden">{t("Type")}</p>
      </div>
      <For each={Object.keys(props.type)}>
        {(key) => (
          <Item parentId={props.id} name={key} item={props.type[key]} />
        )}
      </For>
    </div>
  );
}

function ItemDetails(props: { item: TypeNode }): JSX.Element {
  return (
    <div class="grid grid-cols-[1fr_3fr] gap-y-4 text-sm p-3 overflow-auto fd-scroll-container border-t">
      <div class="prose prose-sm col-span-full prose-no-margin empty:hidden">
        {props.item.description}
      </div>
      <Show when={props.item.typeDescription}>
        {(type) => (
          <>
            <p class={fieldClass}>{t("Type")}</p>
            <p class="my-auto not-prose">{type()}</p>
          </>
        )}
      </Show>
      <Show
        when={props.item.default !== undefined && props.item.default !== null}
      >
        <p class={fieldClass}>{t("Default")}</p>
        <p class="my-auto not-prose">{props.item.default}</p>
      </Show>
      <Show when={props.item.parameters?.length}>
        <p class={fieldClass}>{t("Parameters")}</p>
        <div class="flex flex-col gap-2">
          <For each={props.item.parameters}>
            {(param) => (
              <div class="inline-flex items-center flex-wrap gap-1">
                <p class="font-medium not-prose text-nowrap">{param.name} -</p>
                <div class="prose prose-sm prose-no-margin">
                  {param.description}
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>
      <Show when={props.item.returns}>
        {(returns) => (
          <>
            <p class={fieldClass}>{t("Returns")}</p>
            <div class="my-auto prose prose-sm prose-no-margin">
              {returns()}
            </div>
          </>
        )}
      </Show>
    </div>
  );
}

function Item(props: {
  parentId?: string | false;
  name: string;
  item: TypeNode;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const id = createMemo(() =>
    nonEmpty(props.parentId) === undefined
      ? undefined
      : `${props.parentId}-${props.name}`,
  );

  createEffect(id, (value) => {
    if (value !== undefined && value !== "" && getHash() === value) {
      setOpen(true);
    }
  });

  return (
    <Collapsible
      id={id()}
      open={open()}
      onOpenChange={(next) => {
        if (next && (id() ?? "") !== "") {
          globalThis.history.replaceState(
            globalThis.history.state,
            "",
            `#${id()}`,
          );
        }
        setOpen(next);
      }}
      class={cn(
        "rounded-xl border overflow-hidden scroll-m-20 transition-all",
        open()
          ? "shadow-sm bg-fd-background not-last:mb-2"
          : "border-transparent",
      )}
    >
      <div class="relative flex items-center px-3 not-prose hover:bg-fd-accent">
        <CollapsibleTrigger class="group flex items-center w-full text-start py-2">
          <code
            class={cn(
              "text-fd-primary min-w-fit w-1/4 font-mono font-medium pe-2",
              props.item.deprecated === true &&
                "line-through text-fd-muted-foreground",
            )}
          >
            {props.name}
            {props.item.required !== true && "?"}
          </code>
          <Show
            when={
              props.item.typeDescriptionLink === undefined ||
              props.item.typeDescriptionLink === ""
            }
          >
            <span class="@max-xl:hidden">{props.item.type}</span>
          </Show>
          <ChevronDown class="absolute inset-e-2 size-4 text-fd-muted-foreground transition-transform group-data-[open]:rotate-180" />
        </CollapsibleTrigger>
        <Show when={props.item.typeDescriptionLink}>
          {(href) => (
            <Link
              href={href()}
              class="absolute start-[calc(25%+0.375rem)] underline @max-xl:hidden"
            >
              {props.item.type}
            </Link>
          )}
        </Show>
      </div>
      <CollapsibleContent>
        <ItemDetails item={props.item} />
      </CollapsibleContent>
    </Collapsible>
  );
}

export type { ParameterNode, TypeNode };
export { TypeTable };
