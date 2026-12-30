import type { JSX } from "@solidjs/web";

import { ArrowRight, House } from "@lucide/solid";
import { Link } from "@tanstack/solid-router";
import { HomeLayout } from "fumadocs-ui/layouts/home";

import { baseOptions, homeLinks } from "@/lib/layout.shared";

/** The page shown for an address that does not exist. */
export function NotFound(): JSX.Element {
  return (
    <HomeLayout {...baseOptions()} class="home" links={homeLinks}>
      <section class="home-hero">
        <div class="home-width">
          <h1>
            404 <span>Off trail</span>
          </h1>
          <p>
            Page not found. Try searching the docs or head back to the start.
          </p>
          <div class="home-actions">
            <Link to="/docs/$" params={{ _splat: "" }} class="home-primary">
              Open docs <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link to="/">
              <House aria-hidden="true" size={18} /> Back to home
            </Link>
          </div>
        </div>
      </section>
    </HomeLayout>
  );
}
