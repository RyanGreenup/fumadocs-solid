import recommended from "eslint-plugin-solid/configs/recommended";
import v2 from "eslint-plugin-solid/configs/v2";
import { describe, expect, it } from "vitest";

import {
  base,
  electron,
  playwright,
  solid,
  solidV1,
  tanstackRouter,
  vanillaExtractSolid,
  vite,
} from "../src/index.ts";

/** The whole module, to assert on the export surface rather than a known name. */
const publicApi = await import("../src/index.ts");

describe("public presets", () => {
  it("exports the public presets", () => {
    expect(Object.keys(publicApi).toSorted()).toStrictEqual([
      "base",
      "cliCfg",
      "electron",
      "playwright",
      "solid",
      "solidV1",
      "tanstackRouter",
      "vanillaExtractSolid",
      "vite",
    ]);
  }, 5000);

  it("provides Solid as a complete preset built on base", () => {
    expect(solid.extends).toContain(base);
    expect(solid.jsPlugins).toContainEqual({
      name: "solid-js-custom",
      specifier: "@ryangreenup/oxlint-config/plugins/solid-ref-pattern",
    });
  }, 5000);

  it("targets Solid 2.0 and exposes the settings consumers must repeat", () => {
    expect(solid.settings).toStrictEqual({ solid: { version: 2 } });
    expect(vanillaExtractSolid.settings).toStrictEqual(solid.settings);
  }, 5000);

  it("turns every Solid 2.0-only rule off for Solid 1.x", () => {
    const v2Only = Object.keys(v2.rules).filter(
      (rule) => !(rule in recommended.rules),
    );

    expect(v2Only).toContain("solid/removed-api");
    expect(solidV1.extends).toContain(solid);
    expect(solidV1.rules).toMatchObject(
      Object.fromEntries(v2Only.map((rule) => [rule, "off"])),
    );
  }, 5000);

  it("supports Panda's CommonJS configuration contract", () => {
    expect(base.overrides).toContainEqual({
      files: ["panda.config.ts"],
      rules: {
        "unicorn/prefer-module": "off",
      },
    });
  }, 5000);

  it("provides composable integration presets", () => {
    expect(electron.overrides).toBeDefined();
    expect(playwright.overrides).toBeDefined();
    expect(tanstackRouter.overrides).toBeDefined();
    expect(vite.overrides).toBeDefined();
  }, 5000);

  it("provides vanillaExtractSolid extending solid with style import restriction", () => {
    expect(vanillaExtractSolid.extends).toContain(solid);
    expect(vanillaExtractSolid.overrides).toContainEqual({
      files: ["src/**/*.css.ts"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              {
                name: "@vanilla-extract/css",
                importNames: ["style"],
                message:
                  "Component styles must use @rs/contract vars/Sprinkles or @vanilla-extract/recipes.",
              },
            ],
          },
        ],
      },
    });
  }, 5000);
});
