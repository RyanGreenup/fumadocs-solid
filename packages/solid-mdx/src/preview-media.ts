import type {
  ImportDeclaration,
  JSXAttribute,
  JSXOpeningElement,
  Program,
} from "estree-jsx";
import type { Root } from "mdast";
import type { VFile } from "vfile";

import { visit } from "estree-util-visit";
import { remarkImage } from "fumadocs-core/mdx-plugins";
import { dirname, relative, resolve, sep } from "node:path";
import { visit as visitMarkdown } from "unist-util-visit";

const media = /^(?:img|ImageZoom|audio|video|source|track)$/u;
const nonLocal = /^(?:[a-z][\w+.-]*:|\/\/|#)/iu;

type Attribute = JSXOpeningElement["attributes"][number];

interface LocalMedia {
  attr: JSXAttribute;
  url: string;
}

function isMediaAttribute(tag: string, attr: Attribute): attr is JSXAttribute {
  return (
    attr.type === "JSXAttribute" &&
    attr.name.type === "JSXIdentifier" &&
    (attr.name.name === "src" ||
      (tag === "video" && attr.name.name === "poster"))
  );
}

/** The attribute's string literal, or "" when its value is computed. */
function literalText(attr: JSXAttribute): string {
  const value =
    attr.value?.type === "JSXExpressionContainer"
      ? attr.value.expression
      : attr.value;
  return value?.type === "Literal" && typeof value.value === "string"
    ? value.value
    : "";
}

function localMedia(node: JSXOpeningElement): LocalMedia[] {
  if (node.name.type !== "JSXIdentifier" || !media.test(node.name.name)) {
    return [];
  }
  const tag = node.name.name;
  return node.attributes
    .filter((attr) => isMediaAttribute(tag, attr))
    .map((attr) => ({ attr, url: literalText(attr) }))
    .filter(({ url }) => url !== "" && !nonLocal.test(url));
}

/** Point each attribute at an import of its source, avoiding names in use. */
function importAssets(
  assets: Map<string, JSXAttribute[]>,
  names: Set<string>,
): ImportDeclaration[] {
  const imports: ImportDeclaration[] = [];
  let index = 0;
  for (const [source, attrs] of assets) {
    while (names.has(`__previewMedia${index}`)) {
      index += 1;
    }
    const name = `__previewMedia${index}`;
    index += 1;
    imports.push({
      type: "ImportDeclaration",
      attributes: [],
      source: { type: "Literal", value: source },
      specifiers: [
        { type: "ImportDefaultSpecifier", local: { type: "Identifier", name } },
      ],
    });
    for (const attr of attrs) {
      attr.value = {
        type: "JSXExpressionContainer",
        expression: { type: "Identifier", name },
      };
    }
  }
  return imports;
}

/** remarkImage treats //host/path as a public file even with external disabled. */
export function previewImages(
  publicDir: string,
): (tree: Root, file: VFile) => Promise<void> {
  const transform = remarkImage({ publicDir, external: false });
  return async (tree, file) => {
    // Pass the original local nodes by reference and copy back only the new imports.
    const local: Root = { type: "root", children: [] };
    visitMarkdown(tree, "image", (node) => {
      if (!nonLocal.test(node.url)) {
        local.children.push(node);
      }
    });
    if (local.children.length === 0) {
      return;
    }
    await transform(local, file, (error) => {
      if (error) {
        throw error;
      }
    });
    tree.children.unshift(
      ...local.children.filter((node) => node.type === "mdxjsEsm"),
    );
  };
}

/** remarkImage handles Markdown images, but leaves authored JSX untouched. */
export function previewMedia(
  publicDir: string,
): (tree: Program, file: VFile) => void {
  return (tree: Program, file: VFile) => {
    const names = new Set<string>();
    const assets = new Map<string, JSXAttribute[]>();
    const dir = dirname(file.path);
    visit(tree, (node) => {
      if (node.type === "Identifier" || node.type === "JSXIdentifier") {
        names.add(node.name);
      }
      if (node.type !== "JSXOpeningElement") {
        return;
      }
      for (const { attr, url } of localMedia(node)) {
        const path = url.startsWith("/")
          ? resolve(publicDir, `.${decodeURI(url)}`)
          : resolve(dir, decodeURI(url));
        const source = `./${relative(dir, path).split(sep).join("/")}?url&inline`;
        assets.set(source, [...(assets.get(source) ?? []), attr]);
      }
    });
    tree.body.unshift(...importAssets(assets, names));
  };
}
