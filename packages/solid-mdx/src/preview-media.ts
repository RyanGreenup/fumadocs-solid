import type { ImportDeclaration, JSXAttribute, Program } from "estree-jsx";
import type { Root } from "mdast";
import type { VFile } from "vfile";

import { visit } from "estree-util-visit";
import { remarkImage } from "fumadocs-core/mdx-plugins";
import { dirname, relative, resolve, sep } from "node:path";
import { visit as visitMarkdown } from "unist-util-visit";

const media = /^(?:img|ImageZoom|audio|video|source|track)$/u;
const nonLocal = /^(?:[a-z][\w+.-]*:|\/\/|#)/iu;

/** remarkImage treats //host/path as a public file even with external disabled. */
export function previewImages(
  publicDir: string,
): (tree: Root, file: VFile) => Promise<void> {
  const transform = remarkImage({ publicDir, external: false });
  return async (tree, file) => {
    // Pass the original local nodes by reference and copy back only the new imports.
    const local: Root = { type: "root", children: [] };
    visitMarkdown(tree, "image", (node) => {
      if (!nonLocal.test(node.url)) local.children.push(node);
    });
    if (!local.children.length) return;
    await transform(local, file, (error) => {
      if (error) throw error;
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
      if (
        node.type !== "JSXOpeningElement" ||
        node.name.type !== "JSXIdentifier"
      ) {
        return;
      }
      const tag = node.name.name;
      if (!media.test(tag)) return;
      for (const attr of node.attributes) {
        if (
          attr.type !== "JSXAttribute" ||
          attr.name.type !== "JSXIdentifier" ||
          (attr.name.name !== "src" &&
            !(tag === "video" && attr.name.name === "poster"))
        ) {
          continue;
        }
        const value =
          attr.value?.type === "JSXExpressionContainer"
            ? attr.value.expression
            : attr.value;
        if (value?.type !== "Literal" || typeof value.value !== "string")
          continue;
        const url = value.value;
        if (!url || nonLocal.test(url)) continue;
        const path = url.startsWith("/")
          ? resolve(publicDir, `.${decodeURI(url)}`)
          : resolve(dir, decodeURI(url));
        const source = `./${relative(dir, path).split(sep).join("/")}?url&inline`;
        const attrs = assets.get(source);
        if (attrs) attrs.push(attr);
        else assets.set(source, [attr]);
      }
    });

    const imports: ImportDeclaration[] = [];
    let index = 0;
    for (const [source, attrs] of assets) {
      let name;
      do {
        name = `__previewMedia${index++}`;
      } while (names.has(name));
      imports.push({
        type: "ImportDeclaration",
        attributes: [],
        source: { type: "Literal", value: source },
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name },
          },
        ],
      });
      for (const attr of attrs) {
        attr.value = {
          type: "JSXExpressionContainer",
          expression: { type: "Identifier", name },
        };
      }
    }
    tree.body.unshift(...imports);
  };
}
