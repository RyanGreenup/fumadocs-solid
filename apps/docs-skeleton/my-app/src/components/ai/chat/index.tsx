import type { JSX } from "@solidjs/web";

import { AIChatHeader } from "./header";
import { AIChatInput } from "./input";
import { AIChatMessages } from "./messages";

/** The whole chat: its header, the conversation and the input. */
function AIChatPanel(): JSX.Element {
  return (
    <div class="flex size-full flex-col">
      <AIChatHeader />
      <AIChatMessages class="flex-1" />
      <AIChatInput class="mx-3 mb-3" />
    </div>
  );
}

export { AIChatPanel };
export { AIChatInput } from "./input";
export { AIChatSearch } from "./search-step";
export { AIChatMessages } from "./messages";
export type { AIChatOptions } from "./provider";
export { AIChatProvider, useAIChat } from "./provider";
export { AIChatHeader } from "./header";
export { AIChatTrigger } from "./trigger";
export { AIChatSources } from "./sources";
