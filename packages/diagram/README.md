# @ryangreenup/diagram

Show readers how a request moves through your system. Describe the services,
group them by responsibility, and connect them with arrows. The browser measures
the boxes and uses [ELK](https://eclipse.dev/elk/) to arrange them. You never
need to specify coordinates.

Readers can focus a service to trace its connections or select it to see who
owns it. For example, they can follow an order through checkout to find out
which team handles missing receipts.

## Try it in the docs site

Ryan Greenup maintains this private workspace package as part of
[Fumadocs for Solid JS](../../README.md). Use Node.js 26 and pnpm 12.11.2. Run
these commands from the repository root:

```sh
pnpm install --frozen-lockfile
pnpm exec turbo run build --filter='docs^...'
pnpm --filter docs dev
```

Open
[Where did the receipt go?](http://localhost:3000/docs/component-guide/receipts#trace-the-order)
and select **Mailer** to find the team that handles delivery. If Vite prints a
different port, use that port instead of `3000`.

## Draw the checkout path

Save this example as `apps/docs-skeleton/docs/content/docs/checkout.mdx`. The
site supplies the diagram components. You can use them without imports.

```mdx
---
title: Trace a receipt
---

<Diagram title="Bookshop checkout" legend={{ green: "Receipt delivery" }}>
  <Client id="customer" label="Customer" />
  <Boundary label="Bookshop">
    <Service id="api" label="Checkout" team="Orders">
      Checkout saves the order and queues a receipt request.
    </Service>
    <Database id="orders" label="Orders" />
    <Zone label="Delivery" tone="green">
      <Queue id="receipts" label="Receipt queue" />
      <Worker id="mailer" label="Mailer" facts={{ Team: "Messaging" }}>
        The mailer reads the queue and sends the receipt by email.
      </Worker>
    </Zone>
  </Boundary>
  <Flow path="customer > api > orders, receipts" />
  <Edge from="receipts" to="mailer" label="Receipt request" tone="green" />
</Diagram>
```

Open [Trace a receipt](http://localhost:3000/docs/checkout). Focus **Checkout**
to highlight both branches. The database stores the order, but the mailer reads
from the queue. Select **Receipt queue**, then follow **Mailer** under **Sends
to** to find the team name.

### Connect the parts

Give each endpoint a unique `id`. Use `label` for the name readers see. You can
change a label without changing any arrows.

- Use `Flow` for a sequence. In the example, `>` connects each step to the next.
  The comma sends arrows from `api` to both `orders` and `receipts`.
- Use `Edge` to name a connection. Set `from` and `to` to endpoint IDs and
  `label` to the message or action. Both `Edge` and `Flow` accept `tone` and
  `dashed`.
- Use `Boundary` for a unit you deploy or run together. Add `kind="VPC"` to show
  a tag. Use `Zone` to group related nodes and give them a common color. Use
  `Nest` to put each successive group inside the previous one.

The layout follows source order and runs downward by default. Set
`direction="right"` on `Diagram` for a left-to-right layout. To keep a long list
of modules in compact rows, point the arrow at their zone instead of individual
modules.

### Choose what readers see

The element name sets the default icon, shape, and color for each node.

| What you want to show        | Elements                                                          |
| ---------------------------- | ----------------------------------------------------------------- |
| People, systems, and traffic | `Client`, `External`, `Gateway`, `Router`, `Probe`                |
| Programs and code            | `Service`, `Worker`, `Function`, `Module`                         |
| Data and configuration       | `Database`, `Cache`, `Store`, `Queue`, `State`, `Model`, `Config` |

Add a `summary` under the diagram title. Use `legend` to explain the colors.
Choose `blue`, `green`, `orange`, `violet`, `red`, or `grey` for `tone`. A
node's own `tone` overrides its zone. To change its shape, set `shape` to `box`,
`pill`, or `hex`.

Keep labels short and put extra context where readers can ask for it:

- Add `detail` for a second line or `team`, `cost`, and `tech` for badges.
  Choose `live`, `beta`, `planned`, or `deprecated` for `status`.
- Use `facts` on a node, zone, or boundary for rows in the details dialog. Write
  longer explanations between a node's opening and closing tags.
- Pass source code as a string expression, such as `code={"fn main() {\n}"}`.
  The hover card previews the code. The dialog shows the full text.

See the [MDX showcase](examples/showcase.mdx) for more examples and the
[vocabulary](src/vocabulary.ts) for every element and attribute.

## Use the package in another renderer

The
[docs site adapter](../../apps/docs-skeleton/docs/src/components/diagram.tsx)
draws each diagram when the page loads and removes it when the reader leaves.
Choose one of these approaches for your own renderer:

- **Solid 2 on the server:** Pass `diagramComponents` from
  `@ryangreenup/diagram/solid` to your MDX renderer. The server writes a text
  outline and a JSON model. Import `@ryangreenup/diagram/client` once in your
  browser entry point. It draws every diagram it finds when the document loads.
- **Direct browser rendering:** Import `buildModel` from `@ryangreenup/diagram`.
  Pass it a root [descriptor](src/model.ts) to create a `DiagramModel`. Call
  `mountDiagram(host, model)` from `@ryangreenup/diagram/view`. Call the cleanup
  function it returns when you remove the diagram.

For either approach, import `@ryangreenup/diagram/css/diagram.css` into your
app. Set [CSS variables](css/diagram.css) such as `--dg-bg`, `--dg-ink`, and
`--dg-font` on a parent element to match your site.

## Troubleshoot

| Symptom                             | What to do                                                                                                      |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| The page shows only a text outline. | Make sure the browser loads the client script. Without JavaScript, readers can still read the outline.          |
| An arrow disappears.                | Compare the IDs in `from`, `to`, or `path` with the node IDs. The renderer skips arrows with unknown endpoints. |
| An arrow points to the wrong box.   | Look for duplicate IDs. The first box keeps the ID and the second gets a new one.                               |

If you build models directly, inspect `model.warnings` for the IDs that caused
the problem.

## Get help and contribute

[Report an issue](https://github.com/ryangreenup/fumadocs-solid/issues) with the
smallest diagram that reproduces the problem. Include the warning text and
describe what you expected to see.

If you change the package, add a case to the [tests](tests/) and run these
commands from the repository root before you open a pull request:

```sh
pnpm --filter @ryangreenup/diagram build
pnpm --filter @ryangreenup/diagram check-types
pnpm --filter @ryangreenup/diagram test
```

## License

This package adapts the React prototype `JSX diagram primitives.html` for
Solid 2. The [package manifest](package.json) specifies the
[MIT License](https://opensource.org/license/mit).
