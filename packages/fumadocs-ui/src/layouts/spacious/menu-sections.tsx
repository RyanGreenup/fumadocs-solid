import type { JSX } from "@solidjs/web";

import { createMemo, Show } from "solid-js";

import { useSpaciousLayout } from "./context";
import { Languages } from "./languages";
import { LinkItems } from "./link-items";
import { MainSection } from "./main-section";

/** The sections of the menu, each of which can be missing. */
function MenuSections(): JSX.Element {
  const layout = useSpaciousLayout();
  const { slots } = layout;
  const iconLinks = createMemo(() =>
    layout.menuItems.filter((item) => item.type === "icon"),
  );
  return (
    <>
      <MainSection />
      <Show when={slots.languageSelect}>
        <Languages class="lg:hidden" />
      </Show>
      <Show when={iconLinks().length > 0}>
        <LinkItems items={iconLinks()} />
      </Show>
    </>
  );
}

export { MenuSections };
