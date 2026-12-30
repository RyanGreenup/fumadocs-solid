// Compile the app into a single self-contained executable at dist/rust-example.
// The Solid plugin is required here: bunfig.toml's preload only applies to
// `bun run`, not to Bun.build.
import type { BunPlugin, OnResolveArgs, OnResolveResult } from "bun";

import solidPlugin from "@opentui/solid/bun-plugin";

async function externalWhenAbsent(
  args: OnResolveArgs,
): Promise<OnResolveResult | undefined> {
  let installed = true;
  try {
    await Bun.resolve(args.path, args.resolveDir);
  } catch {
    installed = false;
  }
  return installed ? undefined : { path: args.path, external: true };
}

// @opentui/core dynamically imports a native package for every platform, and
// Bun resolves all of them while compiling. pnpm installs only the host's
// variant (e.g. not linux-x64-musl on glibc), so keep absent variants external
// rather than failing the build. Same approach as opentui's examples build.
const nativeVariantsPlugin: BunPlugin = {
  name: "opentui-native-variants",
  setup(build) {
    build.onResolve(
      { filter: /^@opentui\/core-(?:darwin|linux|win32)-/u },
      externalWhenAbsent,
    );
    // NAPI-RS's generated loader probes other platforms and optional WASI
    // packages. Embed the installed host addon; leave absent probes external.
    build.onResolve(
      { filter: /^(?:@ryangreenup\/tui-example-lib-|\.\/rs-lib\.)/u },
      externalWhenAbsent,
    );
  },
};

const result = await Bun.build({
  entrypoints: ["./src/index.ts"],
  target: "bun",
  minify: true,
  // Precompile to JavaScriptCore bytecode for faster startup. OpenTUI uses
  // top-level await, which bytecode only supports in ESM output.
  bytecode: true,
  format: "esm",
  plugins: [nativeVariantsPlugin, solidPlugin],
  compile: {
    outfile: "./dist/rust-example",
    // A compiled binary otherwise loads bunfig.toml and .env from whatever
    // directory it runs in. A CLI tool runs inside other projects, where a
    // bunfig preload breaks startup and a .env leaks settings into the app.
    autoloadBunfig: false,
    autoloadDotenv: false,
  },
});

// Show warnings and info even on success, not only errors on failure.
for (const log of result.logs) {
  process.stderr.write(`${Bun.inspect(log)}\n`);
}

if (result.success) {
  const built = result.outputs.map((output) => output.path).join(", ");
  process.stdout.write(`Built ${built}\n`);
} else {
  process.exitCode = 1;
}
