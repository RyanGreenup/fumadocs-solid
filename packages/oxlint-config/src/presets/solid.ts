import type { OxlintConfig } from "oxlint";

import { defineConfig as defineOxConfig } from "oxlint";

import solidJson from "../generated/recommended/solid-recommended.json";
import { asConfig } from "../internal/as-config";
import { base } from "./base";
/* Generated at build time by scripts/generate/index.ts; carries the
 * jsPlugins entry that loads eslint-plugin-solid at lint time.
 */

/** eslint-plugin-solid's Solid 2.0 set, run through the JS plugin */
const solidRecommended: OxlintConfig = asConfig(solidJson);

/** A config whose `settings` are always set, so consumers can repeat them */
export type SolidConfig = OxlintConfig &
  Required<Pick<OxlintConfig, "settings">>;

/* This module is the Solid 2.0 entry point: it pulls in eslint-plugin-solid's
 * v2 set plus our custom ref-pattern plugin, neither of which belong
 * in the framework-agnostic base, then curates rule levels on top.
 *
 * Oxlint does not inherit `settings` through `extends`, so consumers must also
 * pass `settings: solid.settings`. Without it, the version-aware rules fall
 * back to Solid 1.x behaviour.
 */
export const solid: SolidConfig = defineOxConfig({
  extends: [base, solidRecommended],
  jsPlugins: [
    {
      name: "solid-js-custom",
      specifier: "@ryangreenup/oxlint-config/plugins/solid-ref-pattern",
    },
  ],
  settings: { solid: { version: 2 } },
  rules: {
    // Replaced by solid-js-custom/init-declarations, which permits the
    // SolidJS pattern of assigning a variable through a JSX ref
    "init-declarations": "off",
    "solid-js-custom/init-declarations": ["error", "always"],
    // favour idiomatic
    "solid/prefer-show": "error",
    // Deprecated in Solid JS 2.0
    "solid/prefer-classlist": "off",
    // These should be default, but for posterity's sake
    "solid/components-return-once": "error",
    "solid/event-handlers": "error",
    "solid/imports": "error",
    "solid/jsx-no-duplicate-props": "error",
    "solid/jsx-no-script-url": "error",
    "solid/jsx-no-undef": "error",
    "solid/jsx-uses-vars": "error",
    "solid/no-array-handlers": "error",
    "solid/no-destructure": "error",
    "solid/no-innerhtml": "error",
    "solid/no-react-specific-props": "error",
    "solid/no-unknown-namespaces": "error",
    "solid/no-unused-signal": "error",
    "solid/prefer-for": "error",
    "solid/prefer-structured-class": "error",
    "solid/reactivity": "error",
    "solid/self-closing-comp": "error",
    "solid/style-prop": "error",
  },
});
