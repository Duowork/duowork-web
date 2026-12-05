/// <reference types="node" />
import { existsSync, statSync } from "node:fs";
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
