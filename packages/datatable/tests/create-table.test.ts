import { createRoot, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../src";
import type { SortingState } from "../src/tanstack/table";

import { createDatatableTable } from "../src/create-table";

vi.setConfig({ testTimeout: 5000 });

interface Item {
  id: number;
  name: string;
}

const COLUMNS: ColumnDef<Item>[] = [
  { accessorKey: "id", header: "Id" },
  { accessorKey: "name", header: "Name" },
];

const ID: SortingState = [{ desc: false, id: "id" }];
const ID_AND_NAME: SortingState = [
  { desc: false, id: "id" },
  { desc: true, id: "name" },
];

describe("datatable table", () => {
  it("applies every sort update made before a flush", () => {
    const reported: SortingState[] = [];
    const { dispose, table } = createRoot((disposeRoot) => ({
      dispose: disposeRoot,
      ...createDatatableTable<Item>({
        columns: COLUMNS,
        data: [],
        onSortingChange: (sorting) => {
          reported.push(sorting);
        },
      }),
    }));
    table.setSorting((previous) => [...previous, ...ID]);
    table.setSorting((previous) => [...previous, { desc: true, id: "name" }]);
    flush();

    expect(table.getColumn("id")?.getIsSorted()).toBe("asc");
    expect(table.getColumn("name")?.getIsSorted()).toBe("desc");
    expect(reported).toStrictEqual([ID, ID_AND_NAME]);

    dispose();
  });
});
