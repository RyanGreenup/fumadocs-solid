// Fills content/docs/stress with a deep, seeded tree of dummy pages for
// stress testing the sidebar and search. Run with --clean to delete it again.
//
//   node scripts/gen-stress-docs.ts [--count 1000] [--depth 7] [--seed 42] [--clean]

import { faker } from "@faker-js/faker";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({
  options: {
    count: { type: "string", default: "1000" },
    depth: { type: "string", default: "7" },
    seed: { type: "string", default: "42" },
    clean: { type: "boolean", default: false },
  },
});

const root = join(import.meta.dirname, "../content/docs/stress");

interface Folder {
  slug: string;
  title: string;
  depth: number;
  parent: Folder | undefined;
  folders: Folder[];
  pages: { slug: string; title: string }[];
  used: Set<string>;
}

const title = (words: string): string =>
  words.replaceAll(/\b\w/gu, (c) => c.toUpperCase());

function slugFor(folder: Folder, words: string): string {
  const base = words
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "");
  let slug = base;
  let copy = 1;
  while (folder.used.has(slug) || slug === "index") {
    copy += 1;
    slug = `${base}-${copy}`;
  }
  folder.used.add(slug);
  return slug;
}

function newFolder(
  parent: Folder | undefined,
  words: string,
  depth: number,
): Folder {
  const folder: Folder = {
    slug: "",
    title: title(words),
    depth,
    parent,
    folders: [],
    pages: [],
    used: new Set(),
  };
  if (parent) {
    folder.slug = slugFor(parent, words);
    parent.folders.push(folder);
  }
  return folder;
}

// Grow the tree one node at a time from a random folder, so the shape is
// uneven: some branches end up wide and shallow, others narrow and deep.
function growTree(total: number, maxDepth: number): Folder[] {
  const tree = newFolder(undefined, "Stress Test", 0);
  tree.slug = "stress";
  const folders = [tree];
  // Every folder has an index page.
  for (let pages = 1; pages < total; pages += 1) {
    const parent = faker.helpers.arrayElement(folders);
    const words = faker.helpers.arrayElement([
      () => faker.hacker.noun(),
      () => `${faker.hacker.adjective()} ${faker.hacker.noun()}`,
      () => faker.commerce.department(),
      () => faker.company.buzzNoun(),
      () => `${faker.word.adjective()} ${faker.word.noun()}`,
    ])();
    if (
      parent.depth < maxDepth &&
      faker.datatype.boolean({ probability: 0.3 })
    ) {
      folders.push(newFolder(parent, words, parent.depth + 1));
    } else {
      parent.pages.push({ slug: slugFor(parent, words), title: title(words) });
    }
  }
  return folders;
}

function urlOf(folder: Folder): string {
  const parts: string[] = [];
  for (let f: Folder | undefined = folder; f; f = f.parent) {
    parts.unshift(f.slug);
  }
  return `/docs/${parts.join("/")}`;
}

function body(pageTitle: string, folder: Folder): string {
  const siblings = folder.pages
    .filter((p) => p.title !== pageTitle)
    .slice(0, 3);
  const sections = faker.number.int({ min: 2, max: 5 });
  const out: string[] = [faker.lorem.paragraph({ min: 2, max: 5 })];
  for (let i = 0; i < sections; i += 1) {
    out.push(
      `## ${title(faker.lorem.words({ min: 2, max: 4 }))}`,
      faker.lorem.paragraphs({ min: 1, max: 3 }, "\n\n"),
    );
    if (faker.datatype.boolean({ probability: 0.4 })) {
      out.push(`### ${title(faker.lorem.words(3))}`, faker.lorem.paragraph());
    }
    switch (faker.number.int(3)) {
      case 0: {
        out.push(
          Array.from(
            { length: faker.number.int({ min: 3, max: 6 }) },
            () => `- ${faker.lorem.sentence()}`,
          ).join("\n"),
        );
        break;
      }
      case 1: {
        out.push(
          [
            "```ts",
            `const ${faker.hacker.noun().replaceAll(/\W/gu, "")} = ${JSON.stringify({ id: faker.string.uuid(), port: faker.internet.port() })};`,
            "```",
          ].join("\n"),
        );
        break;
      }
      case 2: {
        out.push(
          [
            "| Name | Version | Owner |",
            "| --- | --- | --- |",
            ...Array.from(
              { length: 4 },
              () =>
                `| ${faker.hacker.abbreviation()} | ${faker.system.semver()} | ${faker.person.fullName()} |`,
            ),
          ].join("\n"),
        );
        break;
      }
      default: {
        break;
      }
    }
  }
  if (siblings.length > 0) {
    out.push(
      "## See also",
      siblings
        .map((s) => `- [${s.title}](${urlOf(folder)}/${s.slug})`)
        .join("\n"),
    );
  }
  return out.join("\n\n");
}

function page(pageTitle: string, folder: Folder): string {
  const frontmatter = `---\ntitle: ${JSON.stringify(pageTitle)}\ndescription: ${JSON.stringify(faker.company.catchPhrase())}\n---`;
  return `${frontmatter}\n\n${body(pageTitle, folder)}\n`;
}

/** The text of every file in a folder, by path. */
function filesOf(folder: Folder, dir: string): [path: string, text: string][] {
  return [
    [
      join(dir, "meta.json"),
      `${JSON.stringify({ title: folder.title }, undefined, 2)}\n`,
    ],
    [join(dir, "index.md"), page(folder.title, folder)],
    ...folder.pages.map((item): [string, string] => [
      join(dir, `${item.slug}.md`),
      page(item.title, folder),
    ]),
    ...folder.folders.flatMap((child) => filesOf(child, join(dir, child.slug))),
  ];
}

async function main(): Promise<void> {
  await rm(root, { recursive: true, force: true });
  if (args.clean) {
    process.stdout.write(`Removed ${root}\n`);
    return;
  }

  faker.seed(Number(args.seed));
  const total = Number(args.count);
  const folders = growTree(total, Number(args.depth));
  await Promise.all(
    filesOf(folders[0], root).map(async ([path, text]) => {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, text);
    }),
  );
  const deepest = Math.max(...folders.map((folder) => folder.depth));
  process.stdout.write(
    `Wrote ${total} pages in ${folders.length} folders (max depth ${deepest}) to ${root}\n`,
  );
}

await main();
