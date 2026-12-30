import { createContext, useContext } from "solid-js";

import type { DocsPageProps, DocsPageSlots } from ".";

export const PageContext = createContext<
  | {
      full: NonNullable<DocsPageProps["full"]>;
      slots: DocsPageSlots;
    }
  | false
>(false);

/** Reads the slots and width of the page around a component. */
export function useDocsPage(): {
  full: NonNullable<DocsPageProps["full"]>;
  slots: DocsPageSlots;
} {
  const context = useContext(PageContext);
  if (context === false) {
    throw new Error(
      "Please use page components under <DocsPage /> (`fumadocs-ui/layouts/docs/page`).",
    );
  }
  return context;
}
