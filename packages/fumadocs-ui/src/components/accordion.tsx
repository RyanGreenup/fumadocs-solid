import type { ComponentProps, JSX } from "@solidjs/web";

import { createAccordionController } from "@ui-sdk/solid/accordion";
import { createMemo, createUniqueId, omit, onSettled, Show } from "solid-js";

import {
  Accordion as Root,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CopyLinkButton } from "@/components/ui/copy-link-button";
import { mergeRefs } from "@/utils/merge-refs";
import { t } from "@/utils/t";
import { getHash } from "@/utils/urls";

/** A list of accordions that opens the one named by the URL hash. */
function Accordions(props: ComponentProps<typeof Root>): JSX.Element {
  let root!: HTMLDivElement;
  const controller = createMemo(
    () => props.controller ?? createAccordionController(),
  );

  function openFromHash(): void {
    const hash = getHash();
    if (!hash) {
      return;
    }
    const header = document.querySelector<HTMLElement>(`#${CSS.escape(hash)}`);
    if (header?.closest('[data-slot="accordion"]') !== root) {
      return;
    }
    const value = header.dataset.accordionValue;
    if (value !== undefined && value !== "") {
      controller().open(value);
    }
  }

  onSettled(() => {
    openFromHash();
    globalThis.addEventListener("hashchange", openFromHash);
    return () => {
      globalThis.removeEventListener("hashchange", openFromHash);
    };
  });

  return (
    <Root
      aria-label={t("Accordion", { note: "aria-label" })}
      {...props}
      ref={(el) => {
        root = el;
        mergeRefs<HTMLDivElement>(props.ref)(el);
      }}
      controller={controller()}
    />
  );
}

/** One item of `<Accordions />`. An `id` adds a button to copy its link. */
function Accordion(
  props: Omit<
    ComponentProps<typeof AccordionItem>,
    "value" | "title" | "children"
  > & {
    children?: JSX.Element;
    title: JSX.Element;
    value?: string;
  },
): JSX.Element {
  const fallback = createUniqueId();
  const title = createMemo(() => props.title);
  const value = createMemo(() => {
    if (props.value !== undefined) {
      return props.value;
    }
    const label = title();
    return typeof label === "string" || typeof label === "number"
      ? String(label)
      : fallback;
  });

  const rest = omit(props, "title", "id", "children");
  return (
    <AccordionItem {...rest} value={value()}>
      <AccordionHeader id={props.id} data-accordion-value={value()}>
        <AccordionTrigger>{title()}</AccordionTrigger>
        <Show when={props.id}>{(id) => <CopyLinkButton id={id()} />}</Show>
      </AccordionHeader>
      <AccordionContent hiddenUntilFound>
        <div class="px-4 pb-2 text-[0.9375rem] prose-no-margin [&[hidden]:not([hidden='until-found'])]:hidden">
          {props.children}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

export { Accordions, Accordion };
