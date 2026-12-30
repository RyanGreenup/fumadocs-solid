import type { InferToolOutput } from "ai";
import type { DocumentData } from "flexsearch";

import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { createFileRoute } from "@tanstack/solid-router";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  toUIMessageStream,
} from "ai";
import { Document } from "flexsearch";
import { env } from "node:process";
import { z } from "zod";

import { source } from "@/lib/source";

import type { ChatUIMessage, SearchTool } from "../components/ai/search";

interface CustomDocument extends DocumentData {
  url: string;
  title: string;
  description: string;
  content: string;
}
let searchServer!: Document<CustomDocument> | undefined;

function createSearchServer(): Document<CustomDocument> {
  const search = new Document<CustomDocument>({
    document: {
      id: "url",
      index: ["title", "description", "content"],
      store: true,
    },
  });

  for (const page of source.getPages()) {
    search.add({
      title: page.data.title,
      description: page.data.description ?? "",
      url: page.url,
      content: page.data.markdown,
    });
  }

  return search;
}

const requestSchema = z.object({
  messages: z
    .array(
      z.custom<ChatUIMessage>(
        (message) => typeof message === "object" && message !== null,
      ),
    )
    .default([]),
});

const openrouter = createOpenRouter({
  apiKey: env.OPENROUTER_API_KEY,
});

/** Define the system prompt. Update it to provide more specific information. */
const systemPrompt = [
  "You are an AI assistant for a documentation site.",
  "Use the `search` tool to retrieve relevant docs context before answering when needed.",
  'A user message may begin with [Client Context], the page they are reading. For questions about "this page", search its title.',
  "The `search` tool returns raw JSON results from documentation. Use those results to ground your answer and cite sources as markdown links using the document `url` field when available.",
  "If you cannot find the answer in search results, say you do not know and suggest a better search query.",
].join("\n");

const searchTool = tool({
  description: "Search the docs content and return raw JSON results.",
  inputSchema: z.object({
    query: z.string(),
    limit: z.number().int().min(1).max(100).default(10),
  }),
  async execute({ query, limit }): Promise<InferToolOutput<SearchTool>> {
    searchServer ??= createSearchServer();
    const results = await searchServer.searchAsync(query, {
      limit,
      merge: true,
      enrich: true,
    });
    return results;
  },
}) satisfies SearchTool;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async (ctx) => {
        const req = ctx.request;
        const { messages } = requestSchema.parse(await req.json());

        const result = streamText({
          model: openrouter.chat(
            env.OPENROUTER_MODEL ?? "anthropic/claude-sonnet-5.5",
          ),
          stopWhen: stepCountIs(5),
          tools: {
            search: searchTool,
          },
          instructions: systemPrompt,
          messages: await convertToModelMessages<ChatUIMessage>(messages, {
            convertDataPart: (part) => ({
              type: "text",
              text: `[Client Context: ${JSON.stringify(part.data)}]`,
            }),
          }),
          toolChoice: "auto",
        });

        return createUIMessageStreamResponse({
          stream: toUIMessageStream({ stream: result.stream }),
        });
      },
    },
  },
});
