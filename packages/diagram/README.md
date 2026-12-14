# @ryangreenup/diagram

Architecture diagrams written as JSX. Name each thing by what it is, wrap
related things in a zone, and say what talks to what. Layout, colour, arrows,
hover cards and detail dialogs follow from that.

```mdx
<Diagram title="shop-prod" legend={{ blue: "Compute", green: "Data" }}>
  <Client id="users" label="Customers" />

<Boundary kind="VPC" label="main">
  <Zone label="Private subnet" tone="blue">
    <Service id="api" label="api" detail="3 replicas" team="Checkout">
      Handles the storefront API and writes orders.
    </Service>
  </Zone>
  <Zone label="Data subnet">
    <Database id="orders" label="orders" cost="$890/mo" />
  </Zone>
</Boundary>

  <Flow tone="blue" path="users > api" />
  <Edge from="api" to="orders" label="sql" />
</Diagram>
```

## The language

- **Things**: `Client`, `External`, `Gateway`, `Router`, `Service`, `Worker`,
  `Function`, `Module`, `Database`, `Cache`, `Store`, `Queue`, `State`, `Model`,
  `Config`, `Probe`. The element name picks the icon, the shape and the colour.
- **Containers**: `Boundary` (one thing that ships or runs as a unit, with an
  optional `kind` tag), `Zone` (things that belong together; its `tone` colours
  what is inside) and `Nest` (folds its children so each contains the next).
- **Relationships**: `Edge` (`from`, `to`, optional `label`, `tone`, `dashed`)
  and `Flow` (`path="a > b, c"`: `>` chains, commas fan out).
- **Details**, on any thing or container: `detail`, the badges `team`, `cost`,
  `tech` and `status`, `facts={{ ... }}` for the dialog, and prose as children.
  A thing also takes `code`: source shown as written in the hover card (its
  start) and the dialog (all of it). Pass it as a string expression,
  `code={"fn main() {\n}"}`, so newlines survive and MDX does not read the
  braces.

Tones are `blue`, `green`, `orange`, `violet`, `red` and `grey`. Source order is
canvas order; nothing is positioned by hand. `src/vocabulary.ts` holds all of
this as data.

A container with no arrow to or from anything inside it is packed into rows, so
a long list of things does not become one long line. To point at such a list,
draw the arrow to the container: `<Edge from="api" to="libraries" />`.

## How it fits together

A diagram is a plain data model (`DiagramModel`). Front ends describe what was
written and `buildModel` builds the model; one view draws it.

| Entry                                  | What it is                                                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ryangreenup/diagram`                 | The model (`buildModel`), and the vocabulary as data.                                                                                                                                 |
| `@ryangreenup/diagram/solid`           | Solid 2 server components. `diagramComponents` is a map to give an MDX renderer, so a document can write `<Diagram>` without an import. They render an outline and the model as JSON. |
| `@ryangreenup/diagram/view`            | `mountDiagram(host, model)`: draws the model in the DOM. It measures the boxes, lays them out with ELK (loaded on first use) and adds the interactions.                               |
| `@ryangreenup/diagram/client`          | One browser script, with ELK in it, that draws every server-rendered diagram on a page.                                                                                               |
| `@ryangreenup/diagram/css/diagram.css` | The styles. Set `--dg-*` variables on an ancestor to match a page's colours.                                                                                                          |

Layout runs in the browser because it needs the real size of each box. A
server-rendered page therefore needs the client script and the stylesheet;
without script it shows the outline.

Ported from a React prototype (`JSX diagram primitives.html`).
