import type { JSX } from "@solidjs/web";

import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef, DatatableProps, SearchProvider } from "../src";

import { Datatable } from "../src";

vi.setConfig({ testTimeout: 5000 });

interface Person {
  city: string;
  id: number;
  name: string;
}

const CITIES = ["Berlin", "Lima", "Oslo"] as const;
const ROW_COUNT = 600;

const PEOPLE: Person[] = Array.from({ length: ROW_COUNT }, (_unused, id) => ({
  city: CITIES[id % CITIES.length] ?? "Oslo",
  id,
  name: `Person ${id}`,
}));

const COLUMNS: ColumnDef<Person>[] = [
  { accessorKey: "id", header: "Id", meta: { filterVariant: "range" } },
  { accessorKey: "name", header: "Name", meta: { filterVariant: "text" } },
  { accessorKey: "city", header: "City" },
];

// Virtualization needs a container with a real height
const Table = (props: Partial<DatatableProps<Person>>): JSX.Element => (
  <Datatable columns={COLUMNS} data={PEOPLE} height="400px" {...props} />
);

const one = (selector: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`No element matches ${selector}`);
  }
  return element;
};

const oneInput = (selector: string): HTMLInputElement => {
  const element = one(selector);
  if (!(element instanceof HTMLInputElement)) {
    throw new TypeError(`${selector} does not match an input`);
  }
  return element;
};

const rowCount = (): number =>
  document.querySelectorAll('[data-slot="datatable-row"]').length;

const countText = (): string =>
  one('[data-slot="datatable-count"]').textContent;

describe("datatable", () => {
  // Queries go through the document, since the filter popover is portaled
  afterEach(() => {
    cleanup();
  });

  it("renders only a window of the rows", async () => {
    render(() => <Table />);
    await vi.waitFor(() => {
      expect(rowCount()).toBeGreaterThan(0);
    });

    expect(rowCount()).toBeLessThan(40);
    expect(countText()).toBe(`Showing ${ROW_COUNT} of ${ROW_COUNT} rows`);
  });

  it("renders later rows after a scroll", async () => {
    render(() => <Table />);
    // The virtualizer attaches a frame after the table is in the document
    await vi.waitFor(() => {
      expect(rowCount()).toBeGreaterThan(0);
    });
    one('[data-slot="datatable-scroll"]').scrollTop = 48 * 300;
    await vi.waitFor(() => {
      expect(document.querySelector('[data-index="300"]')).not.toBeNull();
    });

    expect(document.querySelector('[data-index="0"]')).toBeNull();
  });

  it("renders more rows when the container grows, and follows new data", async () => {
    const [height, setHeight] = createSignal("200px");
    const [data, setData] = createSignal(PEOPLE);
    render(() => <Table data={data()} height={height()} />);
    await vi.waitFor(() => {
      expect(rowCount()).toBeGreaterThan(0);
    });
    const before = rowCount();
    setHeight("600px");
    await vi.waitFor(() => {
      expect(rowCount()).toBeGreaterThan(before);
    });
    setData(PEOPLE.slice(0, 2));
    await vi.waitFor(() => {
      expect(rowCount()).toBe(2);
    });

    expect(countText()).toBe("Showing 2 of 2 rows");
  });

  it("sorts from a header and reports the direction", async () => {
    render(() => <Table />);
    await vi.waitFor(() => {
      expect(rowCount()).toBeGreaterThan(0);
    });
    const sort = one('th:nth-child(2) [data-slot="datatable-sort"]');
    fireEvent.click(sort);
    // The second click reads the sorting that the first one set
    flush();
    fireEvent.click(sort);
    await vi.waitFor(() => {
      expect(one("th:nth-child(2)").ariaSort).toBe("descending");
    });

    expect(one('[data-index="0"]').textContent).toContain("Person 599");
  });

  it("starts from initialSorting and reports each header sort", async () => {
    const sorts: { desc: boolean; id: string }[][] = [];
    render(() => (
      <Table
        initialSorting={[{ desc: true, id: "name" }]}
        onSortingChange={(sorting) => {
          sorts.push(sorting.map(({ desc, id }) => ({ desc, id })));
        }}
      />
    ));
    await vi.waitFor(() => {
      expect(one("th:nth-child(2)").ariaSort).toBe("descending");
    });
    await vi.waitFor(() => {
      expect(one('[data-index="0"]').textContent).toContain("Person 599");
    });
    // The column is not sort-descending-first, so a click clears a sort that
    // already runs descending
    fireEvent.click(one('th:nth-child(2) [data-slot="datatable-sort"]'));
    await vi.waitFor(() => {
      expect(one("th:nth-child(2)").ariaSort).toBe("none");
    });

    expect(sorts).toStrictEqual([[]]);

    await vi.waitFor(() => {
      expect(one('[data-index="0"]').textContent).toContain("Person 0");
    });
  });

  it("filters the rows with the global search", async () => {
    render(() => <Table />);
    fireEvent.input(one('[data-slot="datatable-search"]'), {
      target: { value: "Lima" },
    });
    await vi.waitFor(() => {
      expect(countText()).toBe(`Showing 200 of ${ROW_COUNT} rows`);
    });
  });

  it("searches with the provider it is given", async () => {
    const queries: string[] = [];
    const provider: SearchProvider = () => (query) => {
      queries.push(query);
      return ["3", "4"];
    };
    render(() => <Table searchProvider={provider} />);
    fireEvent.input(one('[data-slot="datatable-search"]'), {
      target: { value: " anything " },
    });
    await vi.waitFor(() => {
      expect(countText()).toBe(`Showing 2 of ${ROW_COUNT} rows`);
    });

    expect(queries).toStrictEqual(["anything"]);
  });

  it("moves the cursor with the arrow keys and commits with Enter", async () => {
    const onRowSelect = vi.fn<(row: Person, index: number) => void>();
    render(() => <Table onRowSelect={onRowSelect} />);
    const table = one('[data-slot="datatable-table"]');
    fireEvent.keyDown(table, { key: "ArrowDown" });
    fireEvent.keyDown(table, { key: "ArrowDown" });
    fireEvent.keyDown(table, { key: "Enter" });
    await vi.waitFor(() => {
      expect(one('[data-index="1"]').dataset["current"]).toBe("");
    });

    expect(one('[data-index="1"]').ariaSelected).toBe("true");
    expect(onRowSelect).toHaveBeenCalledWith(PEOPLE[1], 1);
  });

  it("uses a custom keymap in place of the default", async () => {
    render(() => <Table keymap={{ j: "moveDown" }} />);
    const table = one('[data-slot="datatable-table"]');
    fireEvent.keyDown(table, { key: "ArrowDown" });
    fireEvent.keyDown(table, { key: "j" });
    await vi.waitFor(() => {
      expect(one('[data-index="0"]').dataset["current"]).toBe("");
    });
  });

  it("filters a column from its checklist popover", async () => {
    render(() => <Table />);
    fireEvent.click(one('button[aria-label="Filter City"]'));
    await vi.waitFor(() => {
      expect(
        document.querySelectorAll('[data-slot="datatable-filter-list"] li'),
      ).toHaveLength(CITIES.length);
    });
    fireEvent.click(one('[data-slot="datatable-filter-list"] li input'));
    // Apply reads the selection that the click staged
    flush();
    fireEvent.click(
      one('[data-slot="datatable-filter-content"] button + button'),
    );
    await vi.waitFor(() => {
      expect(countText()).toBe(`Showing 400 of ${ROW_COUNT} rows`);
    });

    expect(one("th:nth-child(3)").dataset["filtered"]).toBe("");
  });

  it("filters a column from its range popover", async () => {
    render(() => <Table />);
    fireEvent.click(one('button[aria-label="Filter Id"]'));
    const minimum = await vi.waitFor(() =>
      oneInput(
        '[data-slot="datatable-filter-content"] input[aria-label="Minimum"]',
      ),
    );
    // The bounds start from the smallest and largest value of the column
    await vi.waitFor(() => {
      expect(minimum.value).toBe("0");
    });

    expect(
      oneInput(
        '[data-slot="datatable-filter-content"] input[aria-label="Maximum"]',
      ).value,
    ).toBe(String(ROW_COUNT - 1));
    // Showing the bounds does not filter the column
    expect(one("th:nth-child(1)").dataset["filtered"]).toBeUndefined();

    minimum.focus();
    fireEvent.input(minimum, { target: { value: "300" } });
    await vi.waitFor(() => {
      expect(countText()).toBe(`Showing 300 of ${ROW_COUNT} rows`);
    });

    expect(minimum.value).toBe("300");
  });

  it("filters a column from its text popover", async () => {
    render(() => <Table />);
    fireEvent.click(one('button[aria-label="Filter Name"]'));
    const input = await vi.waitFor(() =>
      one('[data-slot="datatable-filter-content"] input'),
    );
    fireEvent.input(input, { target: { value: "Person 59" } });
    await vi.waitFor(() => {
      expect(countText()).toBe(`Showing 11 of ${ROW_COUNT} rows`);
    });
  });

  it("hides the toolbar and the filters when they are off", async () => {
    render(() => (
      <Table
        enableColumnFilters={false}
        enableDownload={false}
        enableGlobalFilter={false}
      />
    ));
    await vi.waitFor(() => {
      expect(rowCount()).toBeGreaterThan(0);
    });

    expect(
      document.querySelector('[data-slot="datatable-toolbar"]'),
    ).toBeNull();
    expect(
      document.querySelector('[data-slot="datatable-filter-trigger"]'),
    ).toBeNull();
  });
});
