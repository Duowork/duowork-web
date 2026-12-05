/// <reference types="node" />
import { existsSync, readFileSync, statSync } from "node:fs";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";
import About from "../pages/About";
import Blog from "../pages/Blog";
import Work from "../pages/Work";
import { CAPANN_PRIVACY } from "./capann-privacy";
import { CASES } from "./cases";
import { LEGAL_PAGES } from "./legal";
import { PAGE_META } from "./page-meta";
import { SITE_ORIGIN } from "./tools";

beforeAll(() => {
  // jsdom has no IntersectionObserver, which <Reveal> relies on.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

describe("page addresses", () => {
  it("never share a name with a folder in public/", () => {
    // GitHub Pages sends /work to a public/work/ folder instead of work.html,
    // which turned a direct visit to the Work page into a redirect and a 404.
    const paths = [
      ...Object.values(PAGE_META).map((page) => page.path),
      ...LEGAL_PAGES.map((page) => page.path),
      CAPANN_PRIVACY.path,
    ];
    for (const path of paths) {
      const folder = `public/${path.slice(1).split("/")[0]}`;
      expect(existsSync(folder) && statSync(folder).isDirectory(), `${folder} clashes with ${path}`).toBe(false);
    }
  });

  it("point every case study at a screenshot that exists", () => {
    for (const study of CASES) {
      if (study.image) expect(existsSync(`public${study.image}`), study.image).toBe(true);
    }
  });
});

describe("link previews", () => {
  it("point at an image that exists, from the domain itself", () => {
    const html = readFileSync("index.html", "utf8");
    const images = [...html.matchAll(/(?:og|twitter):image"\s+content="([^"]+)"/g)].map((match) => match[1]);
    expect(images).toHaveLength(2);
    for (const url of images) {
      expect(url).toMatch(/^https:\/\/duowork\.tech\//);
      expect(existsSync(`public${new URL(url).pathname}`), url).toBe(true);
    }
  });
});

describe("site address", () => {
  it("matches the domain GitHub Pages serves, so canonicals never point at a redirect", () => {
    // public/CNAME is the domain the site is served from; www redirects to it.
    const domain = readFileSync("public/CNAME", "utf8").trim();
    expect(SITE_ORIGIN).toBe(`https://${domain}`);

    const html = readFileSync("index.html", "utf8");
    expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/" />`);
    expect(html).toContain(`<meta property="og:url" content="${SITE_ORIGIN}/" />`);
    expect(html).not.toContain(`www.${domain}`);
  });
});

describe("icons", () => {
  it("all exist, wherever the page or the app manifest refers to them", () => {
    const html = readFileSync("index.html", "utf8");
    const fromHtml = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(
      (match) => match[1],
    );
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
    const fromManifest = [
      ...manifest.icons,
      ...manifest.shortcuts.flatMap((shortcut: { icons: { src: string }[] }) => shortcut.icons),
    ].map((icon: { src: string }) => icon.src);

    expect(fromHtml.length).toBeGreaterThan(0);
    for (const path of [...fromHtml, ...fromManifest]) {
      expect(existsSync(`public${path}`), path).toBe(true);
    }
    expect(manifest.icons.some((icon: { purpose: string }) => icon.purpose === "maskable")).toBe(true);
  });
});

describe("page titles", () => {
  it("are set by each page", () => {
    for (const [Page, meta] of [
      [Work, PAGE_META.work],
      [About, PAGE_META.about],
      [Blog, PAGE_META.blog],
    ] as const) {
      const { unmount } = render(
        <MemoryRouter>
          <Page />
        </MemoryRouter>,
      );
      expect(document.title).toBe(meta.title);
      unmount();
    }
  });
});
