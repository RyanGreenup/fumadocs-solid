#!/usr/bin/env node

import type { CommandDef } from "citty";

import tab from "@bomb.sh/tab/citty";
import { defineCommand, runCommand, runMain } from "citty";

const ARG_START_INDEX = 2;

type AppHelper = { default: (input: string) => Promise<string> };

function documentCommand(
  name: "render" | "resolve",
  operand: "file" | "route",
  description: string,
) {
  return defineCommand({
    meta: { name, description },
    args: { [operand]: { type: "positional", required: true } },
    async run({ args, rawArgs }) {
      const [input] = args._;
      if (!input?.trim() || rawArgs.length !== (rawArgs[0] === "--" ? 2 : 1)) {
        throw new Error(`Usage: docs-skeleton-cli ${name} <${operand}>`);
      }
      try {
        // Select at runtime so tsdown leaves the app and its Vite plugins out of the CLI.
        const url = new URL(`../../my-app/cli/${name}.mjs`, import.meta.url);
        const helper: AppHelper = await import(url.href);
        const result = await helper.default(input);
        process.stdout.write(result + "\n");
      } catch (error) {
        throw new Error(`${name} ${input}: ${String(error)}`, { cause: error });
      }
    },
  });
}

const createCliCommand = (): CommandDef =>
  defineCommand({
    default: "list",
    meta: {
      description: "Documentation Skeleton",
      name: "docs-skeleton-cli",
      version: "0.0.1",
    },
    subCommands: {
      list: defineCommand({
        args: {
          message: {
            default: "hello",
            description: "Message to print.",
            type: "string",
          } as const,
        },
        meta: {
          description: "Run the command.",
          name: "list",
        },
        run: ({ args }) => {
          console.log(args.message);
        },
      }),
      render: documentCommand(
        "render",
        "file",
        "Render a trusted .md or .mdx file as HTML. Viewing requires inline module scripts.",
      ),
      resolve: documentCommand(
        "resolve",
        "route",
        "Print the absolute source path for a published docs path or HTTP(S) URL.",
      ),
    },
  });

/**
 * Run the CLI command with the provided arguments.
 *
 * @param args - Command line arguments to pass to the CLI.
 * @returns A promise that resolves when the CLI command finishes execution.
 */
const main = async (
  args: string[] = process.argv.slice(ARG_START_INDEX),
): Promise<void> => {
  const command = createCliCommand();
  // Registers the `complete <shell>` subcommand used by the mise enter hooks.
  await tab(command);
  // runMain prints usage to stdout on argument errors. Reserve it for built-ins.
  if (
    args.includes("--help") ||
    args.includes("-h") ||
    (args.length === 1 && (args[0] === "--version" || args[0] === "-v"))
  ) {
    await runMain(command, { rawArgs: args });
  } else {
    await runCommand(command, { rawArgs: args });
  }
};

if (import.meta.main) {
  try {
    await main();
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

export { createCliCommand, main };
