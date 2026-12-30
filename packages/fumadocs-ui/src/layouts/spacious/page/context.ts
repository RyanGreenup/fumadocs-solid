import { createContext, useContext } from "solid-js";

import type { DocsPageSlots } from "./index";

const PageContext = createContext<{
  full: boolean;
  slots: DocsPageSlots;
}>();

/** Reads the slots and width of the page around a component. */
function useDocsPage(): { full: boolean; slots: DocsPageSlots } {
  return useContext(PageContext);
}

export { PageContext, useDocsPage };
