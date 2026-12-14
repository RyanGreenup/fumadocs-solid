import { ArrowRight, ArrowUpRight, Blocks } from "@lucide/solid";
import { createFileRoute, Link } from "@tanstack/solid-router";
import { HomeLayout } from "fumadocs-ui/layouts/home";
import { For } from "solid-js";

import { baseOptions, componentGuide, homeLinks } from "@/lib/layout.shared";
import { appName, gitConfig } from "@/lib/shared";

const home = {
  tagline: "for SolidJS",
  description:
    "Write docs in MDX, add interactive examples, and publish with Solid 2 and TanStack Start.",
  guides: [
    {
      title: "Page patterns",
      description:
        "Guide readers through a task with steps, file trees, and timelines.",
      slug: `${componentGuide}/page-patterns`,
      icon: "/home/book.png",
    },
    {
      title: "UI components",
      description:
        "Add tabs, menus, and controls that readers can try right on the page.",
      slug: `${componentGuide}/ui-kit`,
      icon: "/home/blocks.png",
    },
    {
      title: "Charts and data",
      description:
        "Turn raw data into interactive charts that readers can explore.",
      slug: `${componentGuide}/charts`,
      icon: "/home/chart.png",
    },
  ],
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${appName} ${home.tagline}` },
      { name: "description", content: home.description },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <HomeLayout {...baseOptions()} class="home" links={homeLinks}>
      <section class="home-hero">
        <div class="home-width">
          <h1>
            {appName} <span>{home.tagline}</span>
          </h1>
          <p>{home.description}</p>
          <div class="home-actions">
            <Link to="/docs/$" params={{ _splat: "" }} class="home-primary">
              Get started <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link to="/docs/$" params={{ _splat: componentGuide }}>
              <Blocks aria-hidden="true" size={18} /> Components
            </Link>
          </div>
        </div>
      </section>

      <section class="home-width home-guides">
        <h2>Explore the docs</h2>
        <div class="home-grid">
          <For each={home.guides}>
            {(guide) => (
              <Link to="/docs/$" params={{ _splat: guide.slug }}>
                <img src={guide.icon} alt="" width="48" height="48" />
                <ArrowUpRight aria-hidden="true" size={19} />
                <h3>{guide.title}</h3>
                <p>{guide.description}</p>
              </Link>
            )}
          </For>
        </div>
      </section>

      <footer class="home-footer">
        <div class="home-width">
          <p>Built with Solid 2, TanStack Start, and MDX.</p>
          <nav aria-label="Footer">
            <For each={homeLinks}>
              {(link) => <a href={link.url}>{link.text}</a>}
            </For>
            <a href={`https://github.com/${gitConfig.user}/${gitConfig.repo}`}>
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </HomeLayout>
  );
}
