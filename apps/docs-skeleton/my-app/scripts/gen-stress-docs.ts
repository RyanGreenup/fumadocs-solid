// Fills content/docs/stress with a deep, seeded tree of dummy pages for
// stress testing the sidebar and search. Run with --clean to delete it again.
//
//   node scripts/gen-stress-docs.ts [--count 1000] [--depth 7] [--seed 42] [--clean]

import { faker } from "@faker-js/faker";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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
rmSync(root, { recursive: true, force: true });
if (args.clean) {
  console.log(`Removed ${root}`);
  process.exit(0);
}

const total = Number(args.count);
const maxDepth = Number(args.depth);
faker.seed(Number(args.seed));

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
  words.replace(/\b\w/gu, (c) => c.toUpperCase());

function slugFor(folder: Folder, words: string): string {
  const base = words
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "");
  let slug = base;
  for (let i = 2; folder.used.has(slug) || slug === "index"; i++)
    slug = `${base}-${i}`;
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

const tree = newFolder(undefined, "Stress Test", 0);
tree.slug = "stress";
const folders = [tree];
let pages = 1; // every folder has an index page

// Grow the tree one node at a time from a random folder, so the shape is
// uneven: some branches end up wide and shallow, others narrow and deep.
while (pages < total) {
  const parent = faker.helpers.arrayElement(folders);
  const words = faker.helpers.arrayElement([
    () => faker.hacker.noun(),
    () => `${faker.hacker.adjective()} ${faker.hacker.noun()}`,
    () => faker.commerce.department(),
    () => faker.company.buzzNoun(),
    () => `${faker.word.adjective()} ${faker.word.noun()}`,
  ])();
  if (parent.depth < maxDepth && faker.datatype.boolean({ probability: 0.3 })) {
    folders.push(newFolder(parent, words, parent.depth + 1));
  } else {
    parent.pages.push({ slug: slugFor(parent, words), title: title(words) });
  }
  pages++;
}

function urlOf(folder: Folder): string {
  const parts: string[] = [];
  for (let f: Folder | undefined = folder; f; f = f.parent)
    parts.unshift(f.slug);
  return `/docs/${parts.join("/")}`;
}

function body(pageTitle: string, folder: Folder): string {
  const siblings = folder.pages
    .filter((p) => p.title !== pageTitle)
    .slice(0, 3);
  const sections = faker.number.int({ min: 2, max: 5 });
  const out: string[] = [faker.lorem.paragraph({ min: 2, max: 5 })];
  for (let i = 0; i < sections; i++) {
    out.push(
      `## ${title(faker.lorem.words({ min: 2, max: 4 }))}`,
      faker.lorem.paragraphs({ min: 1, max: 3 }, "\n\n"),
    );
    if (faker.datatype.boolean({ probability: 0.4 })) {
      out.push(`### ${title(faker.lorem.words(3))}`, faker.lorem.paragraph());
    }
    switch (faker.number.int(3)) {
      case 0:
        out.push(
          Array.from(
            { length: faker.number.int({ min: 3, max: 6 }) },
            () => `- ${faker.lorem.sentence()}`,
          ).join("\n"),
        );
        break;
      case 1:
        out.push(
          [
            "```ts",
            `const ${faker.hacker.noun().replace(/\W/gu, "")} = ${JSON.stringify({ id: faker.string.uuid(), port: faker.internet.port() })};`,
            "```",
          ].join("\n"),
        );
        break;
      case 2:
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
      default:
        break;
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

function page(file: string, pageTitle: string, folder: Folder): void {
  const frontmatter = `---\ntitle: ${JSON.stringify(pageTitle)}\ndescription: ${JSON.stringify(faker.company.catchPhrase())}\n---`;
  writeFileSync(file, `${frontmatter}\n\n${body(pageTitle, folder)}\n`);
}

function write(folder: Folder, dir: string): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "meta.json"),
    `${JSON.stringify({ title: folder.title }, null, 2)}\n`,
  );
  page(join(dir, "index.md"), folder.title, folder);
  for (const p of folder.pages)
    page(join(dir, `${p.slug}.md`), p.title, folder);
  for (const f of folder.folders) write(f, join(dir, f.slug));
}

write(tree, root);
const deepest = Math.max(...folders.map((f) => f.depth));
console.log(
  `Wrote ${pages} pages in ${folders.length} folders (max depth ${deepest}) to ${root}`,
);
