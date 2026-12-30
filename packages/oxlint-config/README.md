# `@ryangreenup/oxlint-config`

## Overview

Shared Oxlint presets for TypeScript and Solid projects.

## Philosophy

Better to whitelist over time and enable more categories, As we build up a
ruleset and get tired then we can disable restriction, pedantic and style. This
offers the time to make considered decisions and build up a foundation rather
than waiving them off outright. Avoid `warn` as it's just ignorable
non-actionable noise.

## Installation

Install the config with Oxlint `^1.92.0`. For type-aware linting, also install
`tsrs` `>=7.1.0`. Oxlint uses it as the type-aware backend when it is installed.

```sh
pnpm add -D @ryangreenup/oxlint-config oxlint tsrs
```

The package provides its Solid, SonarJS, and custom JavaScript plugins;
consumers do not install those separately.

## Usage

Choose a complete preset. Add the integration presets that the project uses:

```ts
import { playwright, solid, tanstackRouter } from "@ryangreenup/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [solid, playwright, tanstackRouter],
  settings: solid.settings,
  rules: {
    // Consumer overrides are applied after the shared preset.
    "no-console": "warn",
  },
});
```

Available presets:

- `base` contains the framework-independent TypeScript policy.
- `solid` contains `base` plus the Solid 2.0 rules and custom ref rule. Also set
  `settings: solid.settings` (see below).
- `solidV1` is `solid` without the rules that only hold for Solid 2.0. Use it
  for packages still on Solid 1.x.
- `electron` contains exceptions for Electron main and renderer entry points.
- `playwright` contains exceptions for Playwright configuration and support
  files.
- `tanstackRouter` contains exceptions for TanStack Router route modules.

Oxlint does not inherit `settings` through `extends`. A Solid 2.0 package must
pass them itself, or the version-aware rules (such as `solid/reactivity`) check
for Solid 1.x behaviour:

```ts
export default defineConfig({
  extends: [solid],
  settings: solid.settings,
});
```

Run the workspace-local Oxlint binary:

```sh
pnpm exec oxlint --type-aware --type-check .
```

The recommended rules are generated against the package's pinned Oxlint version.
Avoid older globally installed Oxlint binaries because they may not recognize
every generated rule.

## Formatting

The package also provides the shared oxfmt config as `oxfmt.json` (see the `-c`
paths below). It sets `printWidth: 80`, `proseWrap: "always"`, and an import
sort order of types, then builtins and externals, then internals, then
relatives.

Install oxfmt alongside the config:

```sh
pnpm add -D oxfmt
```

oxfmt has no `extends` key, and it does not discover a config inside
`node_modules`, so pass the shared file explicitly with `-c`. Point the CLI
straight at the exported file:

```sh
pnpm exec oxfmt -c node_modules/@ryangreenup/oxlint-config/oxfmt.json --write .
```

As package scripts:

```json
{
  "scripts": {
    "format": "oxfmt -c node_modules/@ryangreenup/oxlint-config/oxfmt.json --check .",
    "fix": "oxlint --fix .; oxfmt -c node_modules/@ryangreenup/oxlint-config/oxfmt.json ."
  }
}
```

To add per-project overrides, re-export the shared config from a local
`oxfmt.config.ts` and spread your changes on top:

```ts
import shared from "@ryangreenup/oxlint-config/oxfmt.json" with { type: "json" };

const config = {
  ...shared,
  ignorePatterns: ["src/routeTree.gen.ts"],
};

export default config;
```

Point the package scripts at that file. The pre-commit hook runs oxfmt without
`-c`, so it discovers the file on its own:

```sh
pnpm exec oxfmt -c oxfmt.config.ts --write .
```

The `$schema` in `oxfmt.json` is relative to this package, so editor schema
hints resolve only inside this repo. It has no effect on formatting output.

## Migration

Default and preset-subpath exports were removed. Replace imports such as:

```ts
import solid from "@ryangreenup/oxlint-config/solid";
```

with:

```ts
import { solid } from "@ryangreenup/oxlint-config";
```

## Development

```sh
pnpm run generate
pnpm run check-types
pnpm run lint
pnpm run test
pnpm run build
```
