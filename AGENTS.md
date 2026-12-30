# Docs Skeleton - Project Conventions

## Git Usage

1. Stage and commit changes as you go, frequently and regularly
   1. Make use of Tags, they are free so why not mark things
2. Use conventional commit messages
3. Use one line commit messages
   1. Favour more commits to tell the story more clearly
      1. If it seems like a commit won't compile, don't try to part it out,
         rather commit those changes on a branch and merge it in at a point that
         it would build/pass tests etc.
         1. It's crucial committing changes does not add any time to iteration,
            that defeats the benefit.
4. Ensure commit messages are written in the active voice
   1. Omit needless words from commit messages, they should be clear and direct,
      written in the active voice.

## Stack

- Runtime target: Node.js-compatible ESM built from TypeScript.
- Package manager: pnpm workspaces.
- Build: `tsdown`.
- CLI framework: `citty`.
- Tests: `vitest`.
- Type checking: `tsc --skipLibCheck --noEmit` (TypeScript 7).
- Lint/format: `oxlint` and `oxfmt`.

## Project structure

```text
docs-skeleton/
├── apps/docs-skeleton/lib/      # reusable library package
├── apps/docs-skeleton/cli/      # executable CLI package
└── packages/oxlint-config/
```

## Boundaries

- Keep reusable behavior in `lib`.
- Keep CLI argument parsing and process-facing behavior in `cli`.
- The CLI may depend on the library; the library must not depend on the CLI.
- Keep placeholder/example functions generic until real domain behavior is
  added.

## Verification

Run `cargo xtask check` after code changes. For CLI wiring changes, run
`cargo xtask test-e2e` on its own. Pre-push runs `cargo xtask check`.

## UI SDK

From `packages/fumadocs-ui` or `apps/docs-skeleton/my-app`:

- Before using UI SDK, follow the `ui-sdk` skill if installed. Read
  `node_modules/@ui-sdk/solid/docs/llms.txt`.
- Before building a new component, also search
  `node_modules/@ui-sdk/solid/docs/core.md` by heading and read
  `node_modules/@ui-sdk/solid/docs/rendering.md`.
