import { transformAsync } from "@solidjs/compiler";
import { transform } from "esbuild";
import { resolve } from "node:path";

import { createSolidMdxProcessor } from "../core";

const marked = createSolidMdxProcessor({ sourceLines: true });
const plain = createSolidMdxProcessor();

/** Compile a trusted preview on Node for evaluation in the browser. */
export async function compile(
  source: string,
  options: { path?: string; sourceLines?: boolean } = {},
): Promise<string> {
  const path = resolve(options.path ?? "preview.mdx");
  const process = options.sourceLines === false ? plain : marked;
  const file = await process(source, { path });
  const dom = await transformAsync(String(file), {
    filename: `${path}.jsx`,
    generate: "dom",
    moduleName: "@solidjs/web",
    hydratable: false,
  });
  if (!dom.code) {
    throw new Error(`${path}: Solid emitted no code.`);
  }
  const { code } = await transform(dom.code, {
    sourcefile: path,
    format: "cjs",
    platform: "browser",
    target: "es2022",
  });
  if (!code) {
    throw new Error(`${path}: esbuild emitted no code.`);
  }
  return code;
}
