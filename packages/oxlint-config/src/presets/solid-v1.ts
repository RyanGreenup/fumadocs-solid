import type { OxlintConfig } from "oxlint";

import { defineConfig as defineOxConfig } from "oxlint";

import { solid } from "./solid";

/**
 * The Solid preset for packages still on Solid 1.x. It turns off the rules that
 * only hold for Solid 2.0, such as the two-argument `createEffect`.
 */
export const solidV1: OxlintConfig = defineOxConfig({
  extends: [solid],
  rules: {
    "solid/no-accessor-as-prop": "off",
    "solid/no-boolean-enumerated-attribute": "off",
    "solid/no-browser-globals-in-server-function": "off",
    "solid/no-invalid-server-capture": "off",
    // Solid 2.0 effects take a second argument, so only 1.x can reject one
    "solid/no-react-deps": "error",
    "solid/no-single-arg-create-effect": "off",
    "solid/no-store-mutation-outside-setter": "off",
    "solid/no-unused-signal": "off",
    "solid/no-write-in-pure-computation": "off",
    "solid/prefer-structured-class": "off",
    "solid/removed-api": "off",
    "solid/require-async-server-function": "off",
    "solid/valid-use-server": "off",
  },
});
