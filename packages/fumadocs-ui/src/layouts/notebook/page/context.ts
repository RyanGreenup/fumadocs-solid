import { createContext, useContext } from "solid-js";

import type { DocsPageProps, DocsPageSlots } from ".";

export const PageContext = createContext<{
  full: NonNullable<DocsPageProps["full"]>;
  slots: DocsPageSlots;
}>();

/** Reads the slots and width of the page around a component. */
export function useDocsPage(): {
  full: NonNullable<DocsPageProps["full"]>;
  slots: DocsPageSlots;
} {
  return useContext(PageContext);
}
