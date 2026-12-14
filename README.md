# Docs Skeleton

This workspace contains the documentation site and its command-line tools.

## Packages

- `apps/docs-skeleton/docs` contains the [Fumadocs site](apps/docs-skeleton/docs/README.md).
- `apps/docs-skeleton/cli` provides the `docs-skeleton-cli` command.
- `packages/oxlint-config` provides shared oxlint and oxfmt settings.
  Its `generate-artifacts` task writes the recommended-rule JSON under
  `src/generated/`, which is gitignored; `build`, `lint`, `test` and
  `check-types` depend on that task.
- `packages/typescript_config` provides shared strict TypeScript presets.
  See its README for Node, CommonJS, Next.js, Solid/Vite, and Strapi usage.

To add a package, follow the [workspace conventions](docs/aligning-a-package.md).

The shared presets inherit `@tsconfig/strictest` and require erasable syntax,
type-only imports, and explicit exported declaration types. TypeScript checks
without emitting; `tsdown` emits JavaScript and declarations using the `tsgo`
generator. The Strapi preset keeps its independent CommonJS build settings.

## Commands

```sh
pnpm install
pnpm run build
pnpm run test
pnpm run check
pnpm --filter docs dev
```

`check` validates package scripts, the lockfile and catalog versions, then runs
build, lint, type checks, unit tests, and the CLI end-to-end tests without running
source-writing `format` or `fix` tasks. Dependency boundaries are checked last,
because they resolve built and generated files. Run `pnpm run format`
and `pnpm run fix` explicitly to apply changes before checking. Run
`pnpm run test:e2e` to build the CLI and its dependencies before testing the
built executable.

Run `pnpm run deps:cruise` to check dependency boundaries on their own. It runs
dependency-cruiser in each workspace package with a `tsconfig.json`, using the
shared `.dependency-cruiser.cjs` rules.

Turbo caches `test:coverage` output under each package's `coverage/` directory.
Lint tasks also track the workspace `.gitignore`; the shared ESLint package
tracks workspace manifests and Turbo configs because its Turbo rule reads them.

## Shell completions

`mise` enter hooks build the CLI, `bun link` it, and source `docs-skeleton-cli complete
<shell>` for fish, bash and zsh. Set `cli_auto_setup = false` under `[vars]` in `mise.toml` to
turn all of that off.
