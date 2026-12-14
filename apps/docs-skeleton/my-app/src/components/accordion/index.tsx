"use client";

import { Check, LinkIcon } from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Accordion as Root,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from "./ui";
import { buttonVariants } from "../ui/button";
import { cn } from "../../lib/cn";
import { mergeRefs } from "../../lib/merge-refs";
import { t } from "../../lib/t";
import { getHash } from "../../lib/urls";
import { useCopyButton } from "fumadocs-ui/utils/use-copy-button";

export function Accordions({
  ref,
  className,
  type = "single",
  defaultValue,
  ...props
}: Omit<ComponentProps<typeof Root>, "defaultValue" | "multiple"> & {
  type?: "single" | "multiple";
  defaultValue?: string | string[];
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const composedRef = mergeRefs(ref, rootRef);
  const [value, setValue] = useState<string[]>(() =>
    defaultValue === undefined ? [] : ([] as string[]).concat(defaultValue),
  );

  useEffect(() => {
    const openFromHash = () => {
      const id = getHash();
      const element = rootRef.current;
      if (!element || id.length === 0) return;

      const selected = document.getElementById(id);
      if (!selected || !element.contains(selected)) return;
      const value = selected.getAttribute("data-accordion-value");

      if (value) setValue([value]);
    };

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    <Root
      ref={composedRef}
      multiple={type === "multiple"}
      value={value}
      onValueChange={setValue}
      className={(s) =>
        cn(
          "divide-y divide-fd-border overflow-hidden rounded-lg border bg-fd-card",
          typeof className === "function" ? className(s) : className,
        )
      }
      {...props}
    />
  );
}

export function Accordion({
  title,
  id,
  value = String(title),
  children,
  ...props
}: Omit<
  ComponentProps<typeof AccordionItem>,
  "value" | "title" | "children"
> & {
  children?: ReactNode;
  title: string | ReactNode;
  value?: string;
}) {
  return (
    <AccordionItem value={value} {...props}>
      <AccordionHeader id={id} data-accordion-value={value}>
        <AccordionTrigger>{title}</AccordionTrigger>
        {id ? <CopyButton id={id} /> : null}
      </AccordionHeader>
      <AccordionContent hiddenUntilFound>
        <div className="px-4 pb-2 text-[0.9375rem] prose-no-margin [&[hidden]:not([hidden='until-found'])]:hidden">
          {children}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

function CopyButton({ id }: { id: string }) {
  const [checked, onClick] = useCopyButton(() => {
    const url = new URL(window.location.href);
    url.hash = id;

    return navigator.clipboard.writeText(url.toString());
  });

  return (
    <button
      type="button"
      aria-live="polite"
      className={cn(
        buttonVariants({
          variant: "ghost",
          className: "text-fd-muted-foreground me-2",
        }),
      )}
      onClick={onClick}
    >
      {checked ? (
        <Check className="size-3.5" />
      ) : (
        <LinkIcon className="size-3.5" />
      )}
      <span className="sr-only">
        {checked
          ? t("Copied Link", { note: "aria-label" })
          : t("Copy Link", { note: "aria-label" })}
      </span>
    </button>
  );
}
