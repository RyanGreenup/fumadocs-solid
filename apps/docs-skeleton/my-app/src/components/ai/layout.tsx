import {
  DocsLayout as Layout,
  type DocsLayoutProps,
} from "fumadocs-ui/layouts/docs";

import { AIChat, AIChatPanel, AIChatTrigger, useAIChat } from "./search";

export function DocsLayout(props: DocsLayoutProps) {
  return (
    <AIChat>
      <ChatLayout {...props} />
      <AIChatTrigger />
    </AIChat>
  );
}

function ChatLayout(props: DocsLayoutProps) {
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
