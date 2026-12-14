import { Check, LinkIcon } from "@lucide/solid";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createAccordionController } from "@ui-sdk/solid/accordion";
import { Button } from "@ui-sdk/solid/button";
import { createMemo, createUniqueId, omit, onSettled, Show } from "solid-js";

import {
  Accordion as Root,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { mergeRefs } from "@/utils/merge-refs";
import { t } from "@/utils/t";
import { getHash } from "@/utils/urls";
import { useCopyButton } from "@/utils/use-copy-button";

export function Accordions(props: ComponentProps<typeof Root>) {
  let root: HTMLDivElement;
  const controller = createMemo(() => props.controller ?? createAccordionController());

  onSettled(() => {
    function openFromHash() {
      const hash = getHash();
      if (!hash) return;
      const header = document.getElementById(hash);
      if (header?.closest('[data-slot="accordion"]') !== root) return;
      const value = header.dataset.accordionValue;
      if (value) controller().open(value);
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  });

  return (
    <Root
      aria-label={t("Accordion", { note: "aria-label" })}
      {...props}
      ref={mergeRefs<HTMLDivElement>(props.ref, (el) => {
        root = el;
      })}
      controller={controller()}
    />
  );
}

export function Accordion(
  props: Omit<ComponentProps<typeof AccordionItem>, "value" | "title" | "children"> & {
    children?: JSX.Element;
    title: JSX.Element;
    value?: string;
  },
) {
  const fallback = createUniqueId();
  const title = createMemo(() => props.title);
  const value = createMemo(() => {
    if (props.value !== undefined) return props.value;
    const label = title();
    return typeof label === "string" || typeof label === "number" ? String(label) : fallback;
  });

  return (
    <AccordionItem {...omit(props, "title", "id", "children")} value={value()}>
      <div class="flex items-center">
        <AccordionHeader id={props.id} data-accordion-value={value()} class="flex-1">
          <AccordionTrigger>{title()}</AccordionTrigger>
        </AccordionHeader>
        <Show when={props.id}>{(id) => <CopyButton id={id()} />}</Show>
      </div>
      <AccordionContent hiddenUntilFound>
        <div class="px-4 pb-2 text-[0.9375rem] prose-no-margin [&[hidden]:not([hidden='until-found'])]:hidden">
          {props.children}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

function CopyButton(props: { id: string }) {
  const [checked, onClick] = useCopyButton(() => {
    const url = new URL(window.location.href);
    url.hash = props.id;
    return navigator.clipboard.writeText(url.toString());
  });

  return (
    <Button
      aria-live="polite"
      class={buttonVariants({ variant: "ghost", class: "text-fd-muted-foreground me-2" })}
      onClick={onClick}
    >
      {checked() ? <Check class="size-3.5" /> : <LinkIcon class="size-3.5" />}
      <span class="sr-only">
        {checked()
          ? t("Copied Link", { note: "aria-label" })
          : t("Copy Link", { note: "aria-label" })}
      </span>
    </Button>
  );
}
