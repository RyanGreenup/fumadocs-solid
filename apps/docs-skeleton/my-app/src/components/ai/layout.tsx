import type { JSX } from "@solidjs/web";
import type { DocsLayoutProps } from "fumadocs-ui/layouts/docs";

import { DocsLayout as Layout } from "fumadocs-ui/layouts/docs";

import { AIChat, AIChatPanel, AIChatTrigger, useAIChat } from "./search";

/** The docs layout with the assistant beside it. */
function DocsLayout(props: DocsLayoutProps): JSX.Element {
  return (
    <AIChat>
      <ChatLayout {...props} />
      <AIChatTrigger />
    </AIChat>
  );
}

function ChatLayout(props: DocsLayoutProps): JSX.Element {
  const chat = useAIChat();
  const aiChat = {
    get open() {
      return chat.open;
    },
    onOpenChange: chat.setOpen,
    get panel() {
      return <AIChatPanel />;
    },
  };

  return <Layout {...props} aiChat={aiChat} />;
}

export { DocsLayout };
