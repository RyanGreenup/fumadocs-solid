import { describe, expect, it, vi } from "vitest";

import { anchoredSearch, labelSearch } from "../src/label-search";

vi.setConfig({ testTimeout: 5000 });

const LABELS = [
  "main.handleRequest",
  "net/http.(*conn).serve",
  "runtime.gcDrain",
  "runtime.mallocgc",
];

describe("label search", () => {
  it("matches a term as a case-insensitive regular expression", () => {
    expect([...labelSearch("^RUNTIME", LABELS)]).toStrictEqual([
      "runtime.gcDrain",
      "runtime.mallocgc",
    ]);
  });

  it("matches any of the comma separated terms", () => {
    expect([...labelSearch("serve,gcDrain,", LABELS)]).toStrictEqual([
      "net/http.(*conn).serve",
      "runtime.gcDrain",
    ]);
  });

  it("falls back to a fuzzy match when the expression finds nothing", () => {
    expect([...labelSearch("hndlreq", LABELS)]).toStrictEqual([
      "main.handleRequest",
    ]);
  });

  it("returns every fuzzy match", () => {
    const labels = Array.from({ length: 25 }, (_, i) => `handleRequest${i}`);

    expect(labelSearch("hndlreq", labels).size).toBe(labels.length);
  });

  it("falls back to a fuzzy match for an invalid expression", () => {
    expect([...labelSearch("(*conn", LABELS)]).toStrictEqual([
      "net/http.(*conn).serve",
    ]);
  });

  it("anchors a symbol so that only it matches", () => {
    const search = anchoredSearch("net/http.(*conn).serve");

    expect(search).toBe(String.raw`^net/http\.\(\*conn\)\.serve$`);
    expect([...labelSearch(search, LABELS)]).toStrictEqual([
      "net/http.(*conn).serve",
    ]);
  });

  it("anchors a symbol that contains a comma so that only it matches", () => {
    const labels = ["std::map<int, int>::find", "std::map<int", " int>::find"];

    expect([
      ...labelSearch(anchoredSearch("std::map<int, int>::find"), labels),
    ]).toStrictEqual(["std::map<int, int>::find"]);
  });
});
