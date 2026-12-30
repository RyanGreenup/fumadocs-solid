#!/usr/bin/env node

import type { CommandDef } from "citty";

import tab from "@bomb.sh/tab/citty";
import { defineCommand, runCommand, runMain } from "citty";

const ARG_START_INDEX = 2;

interface AppHelper {
  run: (input: string) => Promise<string>;
}

function documentCommand(
  name: "render" | "resolve",
  operand: "file" | "route",
  description: string,
): CommandDef<Record<string, { type: "positional"; required: true }>> {
  return defineCommand({
    meta: { name, description },
    args: { [operand]: { type: "positional", required: true } },
    async run({ args, rawArgs }) {
      const input = args._[0] ?? "";
      if (
        input.trim() === "" ||
        rawArgs.length !== (rawArgs[0] === "--" ? 2 : 1)
      ) {
        throw new Error(`Usage: docs-skeleton-cli ${name} <${operand}>`);
      }
      try {
        // Select at runtime so tsdown leaves the app and its Vite plugins out of the CLI.
        const url = new URL(`../../my-app/cli/${name}.mjs`, import.meta.url);
        // oxlint-disable-next-line typescript/no-unsafe-assignment -- a runtime import is untyped; my-app/cli owns this shape
        const helper: AppHelper = await import(url.href);
        const result = await helper.run(input);
        process.stdout.write(`${result}\n`);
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
  // Registers the `complete <shell>` subcommand that prints shell completions.
  await tab(command);
  const isBuiltIn =
    args.includes("--help") ||
    args.includes("-h") ||
    (args.length === 1 && (args[0] === "--version" || args[0] === "-v"));
  // runMain prints usage to stdout on argument errors. Reserve it for built-ins.
  await (isBuiltIn ? runMain : runCommand)(command, { rawArgs: args });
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
