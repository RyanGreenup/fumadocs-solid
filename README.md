# Fumadocs for Solid JS

This is a fork of Fumadocs adapted to Solid-JS (2.0) off React with some
additional components for data analysis (datatables, chargs and diagrams
largely).

Writers should be able to jump in with built-in components without too much
heartache, developers can still write there own but now they get to do it with
fine-grained reactivity and no hooks.

## Run the site locally

Use [Node.js 26](https://nodejs.org/en/download) and
[pnpm 12.11.2](https://pnpm.io/installation). Run all commands from the
repository root.

1. Install the dependencies and build the local packages that the site imports.

   ```sh
   pnpm install --frozen-lockfile
   pnpm exec turbo run build --filter='docs^...'
   ```

2. Start the development server.

   ```sh
   pnpm --filter docs dev
   ```

3. Open [Start your docs](http://localhost:3000/docs). Under **Add a page**,
   choose **Preview** and expand **Guest order?** to see the help text.

If Vite chooses another port, use the address it prints and append `/docs`. If
Vite cannot find `solid-mdx` or `fumadocs-ui`, repeat the build in step 1.

## Add your first page

[MDX](https://mdxjs.com/) lets you use components inside Markdown. Save this
example as `apps/docs-skeleton/docs/content/docs/receipts.mdx`:

```mdx
---
title: Find a receipt
description: Download a copy of an order receipt.
---

Open **Orders**, select the order number, and choose **Download receipt**.

<Accordions>
  <Accordion title="Guest order?">
    Open your confirmation email and follow the receipt link.
  </Accordion>
</Accordions>
```

Open [Find a receipt](http://localhost:3000/docs/receipts). The file path sets
the URL. The `title` field supplies the sidebar label. Expand **Guest order?**
to check the instructions.

To make the site your own, replace the
[start page](apps/docs-skeleton/docs/content/docs/index.mdx) with your
introduction. Set `appName` and `gitConfig` in
[shared.ts](apps/docs-skeleton/docs/src/lib/shared.ts) to point readers to your
project and its source.

## Choose an example

Browse the
[component guide](apps/docs-skeleton/docs/content/docs/component-guide/index.mdx)
or start with a reader's question:

- [Why did the bookshop lose money?](apps/docs-skeleton/docs/content/docs/component-guide/bookshop.mdx)
  Combine charts and tables with data from SQLite queries.
- [Where did the receipt go?](apps/docs-skeleton/docs/content/docs/component-guide/receipts.mdx)
  Trace an order through a checkout system with diagrams.
- [What kept the CPU busy?](apps/docs-skeleton/docs/content/docs/component-guide/profiles.mdx)
  Compare two flame graphs to find which functions took more time.

## Share an offline preview

The command-line tool can find a page by URL and render it as a standalone HTML
file. Only render files you trust. MDX can run JavaScript.

```sh
pnpm --filter @ryangreenup/docs-skeleton-cli build
cli=apps/docs-skeleton/cli/dist/index.mjs
page=$(node "$cli" resolve /docs/component-guide/commands)
node "$cli" render "$page" > preview.html
```

Open `preview.html` in a browser. Switch between package managers to see the
install command change without a network connection.

## Get help and contribute

[Open an issue](https://github.com/ryangreenup/fumadocs-solid/issues) with the
page URL, the steps you took, and what you expected to see. For a rendering
problem, include the smallest MDX example that shows it.

To contribute a fix or an example, open a pull request. If you add a package,
follow the [workspace conventions](docs/aligning-a-package.md). Run the browser
tests before you submit a change:

```sh
pnpm --filter docs exec playwright install chromium
pnpm --filter docs test
pnpm run test:e2e
```

## License

The [project manifest](package.json) specifies the
[MIT License](https://opensource.org/license/mit). Keep the copyright and
license notices when you redistribute the software.
