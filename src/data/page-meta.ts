/**
 * Titles and descriptions for the site's main pages. They're used twice: by
 * each page as you navigate to it in the app, and by the build, which writes a
 * real HTML file per page (see scripts/static-tool-routes.ts) so a direct visit
 * returns 200 with the right title. Keep this file free of browser imports.
 * Home's own metadata lives in index.html.
 */

export type PageMeta = { path: string; title: string; description: string };

export const PAGE_META = {
  work: {
    path: "/work",
    title: "Our Work | Duowork",
    description:
      "Custom platforms, internal tools and integrations Duowork has built, across subscriptions, e-commerce, real estate, media and developer tools. See the challenge, solution and result behind each.",
  },
  about: {
    path: "/about",
    title: "About | Duowork",
    description:
      "Duowork is a software studio in Abuja, Nigeria, founded by Romeo Agbor Peter. We build custom software and integrate the enterprise tools businesses already depend on.",
  },
  blog: {
    path: "/blog",
    title: "Blog | Duowork",
    description:
      "Notes from the build: thoughts on software, integration, and running a technical studio from Nigeria to a global standard.",
  },
} satisfies Record<string, PageMeta>;
