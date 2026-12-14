import type { Identifier, Literal, Pattern, Program } from "estree-jsx";
import type { Root } from "mdast";
import type { VFile } from "vfile";

import { valueToEstree } from "estree-util-value-to-estree";
import { frontmatter } from "fumadocs-core/content/md/frontmatter";
import { visit } from "unist-util-visit";
import { z } from "zod";

type Transform = (tree: Root, file: VFile) => void;

interface Frontmatter {
  title?: string | undefined;
  description?: string | undefined;
  [key: string]: unknown;
}

declare module "vfile" {
  interface DataMap {
    frontmatter?: Frontmatter;
  }
}

const schema: z.ZodType<Frontmatter> = z.looseObject({
  title: z.string().optional(),
  description: z.string().optional(),
});

const reserved = {
  frontmatter: true,
  extractedReferences: true,
  _markdown: true,
  structuredData: true,
  toc: true,
};

function checkName(exported: Identifier | Literal): void {
  const name =
    exported.type === "Identifier" ? exported.name : String(exported.value);
  if (Object.hasOwn(reserved, name)) {
    throw new Error(`The compiler already exports "${name}".`);
  }
}

function checkBinding(pattern: Pattern | null): void {
  if (!pattern || pattern.type === "MemberExpression") {
    return;
  }
  switch (pattern.type) {
    case "Identifier": {
      checkName(pattern);
      break;
    }
    case "ObjectPattern": {
      for (const prop of pattern.properties) {
        checkBinding(prop.type === "Property" ? prop.value : prop);
      }
      break;
    }
    case "ArrayPattern": {
      for (const item of pattern.elements) {
        checkBinding(item);
      }
      break;
    }
    case "AssignmentPattern": {
      checkBinding(pattern.left);
      break;
    }
    case "RestElement": {
      checkBinding(pattern.argument);
      break;
    }
    // No default
  }
}

function checkStatement(statement: Program["body"][number]): void {
  if (statement.type === "ExportAllDeclaration" && statement.exported) {
    checkName(statement.exported);
  }
  if (statement.type !== "ExportNamedDeclaration") {
    return;
  }
  for (const { exported } of statement.specifiers) {
    checkName(exported);
  }
  const { declaration } = statement;
  if (declaration?.type === "VariableDeclaration") {
    for (const { id } of declaration.declarations) {
      checkBinding(id);
    }
  } else if (declaration?.id) {
    checkName(declaration.id);
  }
}

export type { Frontmatter };

/** Replace the YAML block with blank lines to preserve Markdown positions. */
export function parseDocument(source: string): {
  value: string;
  frontmatter: Frontmatter;
} {
  const { matter, content, data } = frontmatter(source);
  return {
    value: matter.replaceAll(/[^\n]/gu, "") + content,
    frontmatter: schema.parse(data),
  };
}

/** Reject collisions before plugins add their own exports. */
export function checkExports(): (tree: Root) => void {
  return (tree) => {
    visit(tree, "mdxjsEsm", (node) => {
      for (const statement of node.data?.estree?.body ?? []) {
        checkStatement(statement);
      }
    });
  };
}

/** Preserve Markdown link order and duplicates, excluding JSX attributes. */
export function extractReferences({
  development,
}: {
  development: boolean;
}): Transform {
  return (tree, file) => {
    const refs: { href: string }[] = [];
    // Structure exports heading IDs and text, but not the depth used by the TOC.
    const depths: number[] | undefined = development ? [] : undefined;
    visit(tree, (node) => {
      if (node.type === "link") {
        refs.push({ href: node.url });
      } else if (node.type === "heading") {
        depths?.push(node.depth);
      }
    });
    if (depths) {
      file.data["headingDepths"] = depths;
    }
    file.data["extractedReferences"] = refs;
  };
}

/** Emit the metadata that the Fumadocs plugins do not export. */
export function exportMetadata(): Transform {
  return (tree, file) => {
    for (const name of ["frontmatter", "extractedReferences"]) {
      tree.children.unshift({
        type: "mdxjsEsm",
        value: "",
        data: {
          estree: {
            type: "Program",
            sourceType: "module",
            body: [
              {
                type: "ExportNamedDeclaration",
                attributes: [],
                specifiers: [],
                // oxlint-disable-next-line unicorn/no-null -- ESTree requires null for local exports.
                source: null,
                declaration: {
                  type: "VariableDeclaration",
                  kind: "const",
                  declarations: [
                    {
                      type: "VariableDeclarator",
                      id: { type: "Identifier", name },
                      init: valueToEstree(file.data[name]),
                    },
                  ],
                },
              },
            ],
          },
        },
      });
    }
  };
}
