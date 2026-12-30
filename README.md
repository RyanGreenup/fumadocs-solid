# Docs Skeleton

TypeScript CLI, library, SolidJS web apps, and a Rust-backed OpenTUI example.

## Packages

- `apps/docs-skeleton/lib` exports reusable placeholder library functions.
- `apps/docs-skeleton/cli` exposes the `docs-skeleton-cli` command and depends
  on `@ryangreenup/docs-skeleton-lib` via `workspace:*`.
- `apps/docs-skeleton-rs` is a Cargo workspace with the `docs_skeleton` library
  crate, a thin `cli` crate (clap, with shell completions) and
  `workspace_checks`, whose tests enforce the workspace rules. Its
  `package.json` wraps `cargo` and `just` so the root `build`, `lint`,
  `check-types`, `test`, `format` and `fix` tasks include it. `lint` and `test`
  need `just`, `cargo-nextest` and `cargo-deny`, which `mise.toml` lists; see
  its README.
- `packages/oxlint-config` provides shared oxlint and oxfmt config consumed by
  both packages. Its `generate-artifacts` task writes the recommended-rule JSON
  under `src/generated/`, which is gitignored; `build`, `lint`, `test` and
  `check-types` depend on that task.
- `packages/color-scheme` has the logic for color scheme toggle (light, dark and
  system color) for Solid 2.0 apps, including:

  - Saved choice
  - The script that applies it before first paint
  - The Solid provider
  - A Vite plugin for pages with a CSP
  - Electron main and preload parts.

- `packages/electron-config` holds the shared Electron window, navigation and
  zoom settings that the `web` app's desktop build uses.
- `packages/typescript_config` provides shared strict TypeScript presets. See
  its README for Node, CommonJS, Next.js, Solid/Vite, and Strapi usage.

## Rust example

```sh
pnpm exec turbo run build --filter=@ryangreenup/docs-skeleton-rs
./apps/docs-skeleton-rs/target/release/docs-skeleton add 2 3
```

Turbo hashes only the crates' sources, the Cargo manifests, `Cargo.lock` and
`rust-toolchain.toml`, and caches only the release binary; `target/` is cargo's
own incremental cache. A pre-commit hook runs `cargo fmt` when `.rs` files in
this workspace are staged. Delete the directory and its line in
`pnpm-workspace.yaml` if you do not need it.

The following independent web apps are included under `apps/storybook/`:

| Directory                                | Stack                                                                            |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| `web-app`                                | SolidJS + Vite                                                                   |
| `web`                                    | Solid 2.0 + Vite + TanStack Router + Solid UI (Tailwind), with an Electron build |
| `web-app-with-storybook`                 | SolidJS + Vite + Storybook, plain CSS                                            |
| `web-app-with-storybook-tailwind`        | SolidJS + Vite + Storybook + Tailwind CSS                                        |
| `web-app-with-storybook-vanilla-extract` | SolidJS + Vite + Storybook + vanilla-extract                                     |

Delete any app directories you do not want, then run `pnpm install` to refresh
the lockfile. No workspace-glob or shared-package changes are required. Keep
Node 26+ while using these web apps.

The `web` app is the ready-to-use Solid 2.0 scaffold. Its README covers the dev
server, tests and the Electron build;
[docs/adding-solid-ui.md](docs/adding-solid-ui.md) and
[docs/adding-electron-to-solid-js-v2.md](docs/adding-electron-to-solid-js-v2.md)
explain how it was put together. To bring a new or templated package in line
with the workspace configs, see
[docs/aligning-a-package.md](docs/aligning-a-package.md).

The shared presets inherit `@tsconfig/strictest` and require erasable syntax,
type-only imports, and explicit exported declaration types. TypeScript checks
without emitting; `tsdown` emits JavaScript and declarations using the `tsgo`
generator. The Strapi preset keeps its independent CommonJS build settings.

## Commands

Install Rust with Cargo, rustfmt and Clippy for `cargo xtask`. `pnpm install`
still installs the Git hooks without Cargo. The hooks use Cargo when they run.

```sh
pnpm install
cargo xtask build
cargo xtask test
cargo xtask check
pnpm --dir apps/docs-skeleton/cli run cli -- World
```

`cargo xtask check` is also the pre-push check. It checks package scripts, the
lockfile, catalog versions, and xtask itself. Then it builds, lints, type-checks
and tests the packages without applying source fixes. It checks dependency
boundaries last because they depend on built and generated files.

Run `cargo xtask check-ro` for just build, lint, type checks and unit tests. Run
`cargo xtask check-fix` to install dependencies, format and fix sources, then
run `check-ro`. Run `cargo xtask test-e2e` to test the built CLI on its own.

Run `cargo xtask deps-cruise` to check dependency boundaries on their own. It
uses `.dependency-cruiser.cjs` in each workspace package with a `tsconfig.json`.
Run `cargo xtask --help` for the other workspace commands.

Turbo caches `test:coverage` output under each package's `coverage/` directory.
Lint tasks also track the workspace `.gitignore`; the shared ESLint package
tracks workspace manifests and Turbo configs because its Turbo rule reads them.

## Web apps and Storybook

Run one app or Storybook variant at a time; all apps default to Vite port 3000,
and all Storybooks default to port 6006. Override the port when running more
than one.

```sh
pnpm --dir apps/storybook/web-app run dev
pnpm --dir apps/storybook/web-app-with-storybook run storybook
pnpm --dir apps/storybook/web-app-with-storybook run build-storybook
pnpm --dir apps/storybook/web-app-with-storybook exec playwright install chromium
pnpm --dir apps/storybook/web-app-with-storybook exec vitest run --project storybook
```

Substitute either styling variant's directory to use Tailwind or
vanilla-extract. The root build/check tasks include all retained web apps. Build
Storybooks and run their browser tests separately using the commands above; each
app README lists its scripts. Linux hosts may need
`playwright install-deps chromium`.

## Terminal UI example

`apps/tui/app` runs the SolidJS/OpenTUI list example, `apps/tui/ui` provides the
component kit and themes, and `apps/tui/lib` owns the list model in Rust through
N-API bindings. Install Bun, Rust/Cargo, and a native linker toolchain before
building or checking these packages. Copier initializes Git before the optional
`pnpm install` so Lefthook can install the hooks. If you skipped installation,
run `pnpm install` before you start development.

```sh
pnpm exec turbo run build --filter=@ryangreenup/opentui-template-app...
pnpm --dir apps/tui/app run start
```

Build through Turbo so the native backend and component kit are ready, then run
the app directly so it owns the terminal. Use `j`/`k` or arrow keys to move,
Enter to choose, `t` to cycle themes, and `q` to quit. To supply your own items
or run the compiled executable:

```sh
pnpm --dir apps/tui/app run start first second third
./apps/tui/app/dist/rust-example first second third
```

The root build/check tasks include all three TUI packages. Keep the TUI's named
catalogs: its Solid runtime must match its JSX compiler. Delete `apps/tui/` and
run `pnpm install` if you do not need the terminal example or Rust toolchain.

## Shell completions

Build the CLI and link it onto your `PATH`:

```sh
pnpm exec turbo run build --filter='@ryangreenup/docs-skeleton-cli...'
bun link --cwd apps/docs-skeleton/cli
```

Then load the completions from your shell's startup file. In zsh, do this after
`compinit`:

```sh
docs-skeleton-cli complete fish | source   # fish
source <(docs-skeleton-cli complete bash)  # bash
source <(docs-skeleton-cli complete zsh)   # zsh
```
