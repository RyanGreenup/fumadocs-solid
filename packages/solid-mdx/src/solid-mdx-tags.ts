import type { Program } from "estree-jsx";

import { visit } from "estree-util-visit";

/** Make tag defaults callable without changing the later props.components spread. */
export function solidMdxTags(): (tree: Program) => void {
  return (tree: Program) => {
    visit(tree, (node) => {
      if (
        node.type !== "VariableDeclarator" ||
        node.id.type !== "Identifier" ||
        node.id.name !== "_components" ||
        node.init?.type !== "ObjectExpression"
      ) {
        return;
      }
      for (const prop of node.init.properties) {
        if (
          prop.type === "Property" &&
          prop.value.type === "Literal" &&
          typeof prop.value.value === "string"
        ) {
          const props = { type: "Identifier", name: "props" } as const;
          prop.value = {
            type: "ArrowFunctionExpression",
            params: [props],
            expression: true,
            body: {
              type: "JSXElement",
              children: [],
              // oxlint-disable-next-line unicorn/no-null -- ESTree self-closing elements have no closing tag.
              closingElement: null,
              openingElement: {
                type: "JSXOpeningElement",
                selfClosing: true,
                name: { type: "JSXIdentifier", name: prop.value.value },
                attributes: [{ type: "JSXSpreadAttribute", argument: props }],
              },
            },
          };
        }
      }
    });
  };
}
