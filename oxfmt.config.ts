// The pre-commit hook runs oxfmt from here, without `-c`. Packages without
// their own oxfmt config fall back to this one.
export { default } from "./packages/oxlint-config/oxfmt.json" with { type: "json" };
