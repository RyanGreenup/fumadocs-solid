import { describe, expect, it, vi } from "vitest";

import type { ColumnDef, CsvRow } from "../src";

import { buildCsv, escapeCsvField } from "../src";

vi.setConfig({ testTimeout: 5000 });

interface Person {
  name: string;
  score: number;
}

// buildCsv reads a row only through getValue
const fakeRow = (values: Record<string, unknown>): CsvRow => ({
  getValue: (id) => values[id],
});

describe("csv", () => {
  it("leaves plain values as they are", () => {
    expect(escapeCsvField("Ada")).toBe("Ada");
    expect(escapeCsvField(42)).toBe("42");
  });

  it("writes missing values as an empty field", () => {
    // oxlint-disable-next-line unicorn/no-null -- null input is the behaviour under test
    expect(escapeCsvField(null)).toBe("");
    // oxlint-disable-next-line unicorn/no-useless-undefined -- undefined input is the behaviour under test
    expect(escapeCsvField(undefined)).toBe("");
  });

  it("quotes a value that holds a comma, a line break or a quote", () => {
    expect(escapeCsvField("Lovelace, Ada")).toBe('"Lovelace, Ada"');
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
  });

  it("writes a date in ISO form and an object as JSON", () => {
    expect(escapeCsvField(new Date(0))).toBe("1970-01-01T00:00:00.000Z");
    expect(escapeCsvField({ id: 1 })).toBe('"{""id"":1}"');
  });

  it("takes headers from the columns and joins rows with CRLF", () => {
    const columns: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "score", header: "Score" },
    ];
    const rows = [
      fakeRow({ name: "Ada", score: 99 }),
      fakeRow({ name: "Alan", score: 87 }),
    ];

    expect(buildCsv(rows, columns)).toBe("Name,Score\r\nAda,99\r\nAlan,87");
  });

  it("replaces the dots of a nested accessorKey, as the row model does", () => {
    const columns: ColumnDef<Person>[] = [
      { accessorKey: "user.name", header: "Name" },
    ];
    const rows = [fakeRow({ user_name: "Grace" })];

    expect(buildCsv(rows, columns)).toBe("Name\r\nGrace");
  });

  it("uses the column id when the header is not a string", () => {
    const columns: ColumnDef<Person>[] = [
      { accessorKey: "name", header: () => "rendered" },
    ];

    expect(buildCsv([fakeRow({ name: "Ada" })], columns)).toBe("name\r\nAda");
  });

  it("drops a column that has no id", () => {
    const columns: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Name" },
      { header: "Actions" },
    ];

    expect(buildCsv([fakeRow({ name: "Ada" })], columns)).toBe("Name\r\nAda");
  });
});
