import Container from "./Container";
import type { LegalBlock, LegalPageContent } from "../data/legal";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { rise } from "../lib/motion";

const LINK = "underline underline-offset-3 transition-colors duration-200 hover:text-ink-60";

/** Email addresses, and the two bare web addresses the policies mention. */
const LINKABLE = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|ndpc\.gov\.ng|duowork\.tech)/;

/** Turns email addresses and known web addresses in the copy into links. */
function LegalText({ text }: { text: string }) {
  // split() with a capturing group puts each match at an odd index.
  return text.split(LINKABLE).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.includes("@")) {
      return (
        <a key={index} href={`mailto:${part}`} className={LINK}>
          {part}
        </a>
      );
    }
    const external = part !== "duowork.tech";
    return (
      <a
        key={index}
        href={`https://${part}`}
        className={LINK}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {part}
      </a>
    );
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p className="m-0">
        <LegalText text={block} />
      </p>
    );
  }
  if ("subheading" in block) {
    return <h3 className="m-0 mt-3 font-title text-lg font-semibold text-carbon">{block.subheading}</h3>;
  }
  if ("details" in block) {
    return (
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
        {block.details.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-carbon">{label}</dt>
            <dd className="m-0 wrap-anywhere">
              <LegalText text={value} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <ul className="m-0 grid list-disc gap-2 pl-5">
      {block.list.map((item) => (
        <li key={item}>
          <LegalText text={item} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Privacy and Terms, and any other policy: an opening (a short summary or intro
 * paragraphs), a contents list, then the text. Sections are numbered unless the
 * page says otherwise.
 */
export default function LegalPage({ page }: { page: LegalPageContent }) {
  useDocumentMeta(page.metaTitle, page.metaDescription, page.path);
  const numbered = page.numbered !== false;

  return (
    <section className="bg-white pt-[clamp(120px,16vw,180px)] pb-[clamp(64px,9vw,120px)]">
      <Container>
        <h1
          className="m-0 font-title text-[clamp(44px,6vw,84px)] leading-[1.05] font-semibold tracking-[-0.02em]"
          style={rise(0)}
        >
          {page.title}
        </h1>
        <p className="mt-4 mb-0 text-[15px] text-ink-60" style={rise(60)}>
          {page.dateLine ?? `Last updated ${page.updated}`}
        </p>

        {page.intro && (
          <div className="mt-[clamp(24px,4vw,40px)] grid max-w-[68ch] gap-4 text-lg leading-[1.6] text-ink-80" style={rise(120)}>
            {page.intro.map((paragraph) => (
              <p key={paragraph} className="m-0">
                <LegalText text={paragraph} />
              </p>
            ))}
          </div>
        )}

        {page.summary && (
          <div
            className="mt-[clamp(32px,5vw,56px)] rounded-[20px] bg-volt-tint p-[clamp(24px,3vw,36px)]"
            style={rise(120)}
          >
            <h2 className="m-0 mb-3 font-title text-xl font-semibold">{page.summaryHeading}</h2>
            <ul className="m-0 grid list-disc gap-2 pl-5 text-[17px] text-ink-80">
              {page.summary.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-[clamp(40px,6vw,72px)] grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
          <nav aria-label="On this page" className="lg:sticky lg:top-28">
            <h2 className="m-0 mb-2 font-title text-base font-semibold">On this page</h2>
            <ol className="m-0 list-none p-0 text-sm text-ink-60">
              {page.sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex min-h-11 items-center gap-2 transition-colors duration-200 hover:text-carbon lg:min-h-8"
                  >
                    {numbered && <span className="w-5 shrink-0 font-title">{index + 1}</span>}
                    {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="grid max-w-[68ch] gap-[clamp(32px,4vw,48px)]">
            {page.sections.map((section, index) => (
              <article key={section.id} id={section.id}>
                <h2 className="m-0 mb-3 font-title text-[clamp(22px,2.2vw,28px)] leading-[1.2] font-semibold tracking-[-0.01em]">
                  {numbered && `${index + 1}. `}
                  {section.heading}
                </h2>
                <div className="grid gap-3 text-[17px] leading-[1.65] text-ink-80">
                  {section.blocks.map((block, blockIndex) => (
                    <Block key={blockIndex} block={block} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
