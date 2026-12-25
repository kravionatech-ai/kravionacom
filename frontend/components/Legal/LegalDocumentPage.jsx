import StudioArt from "@/components/Common/StudioArt";
import Link from "next/link";

export default function LegalDocumentPage({
  title,
  hindiTitle,
  eyebrow,
  description,
  canonical,
  sections,
  structuredData,
  relatedHref,
  relatedLabel,
  updatedLabel = "June 1, 2025",
  pdfPath,
  pdfLabel = "Download PDF",
}) {
  return (
    <section className="min-h-screen bg-[#1A2E33] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section className="relative overflow-hidden pt-28 pb-16 md:pt-36 md:pb-20">
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <div className="absolute top-0 right-0 h-80 w-80 rounded-full bg-[#E8622A]/12 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-[#2A4A52]/25 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)",
              backgroundSize: "42px 42px",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-[#6B8E96]">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#F28C5E] transition-colors"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-[#F28C5E]" aria-current="page">
                {title}
              </li>
            </ol>
          </nav>

          <div className="mx-auto max-w-7xl grid items-center gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <div className="max-w-4xl">
                <p className="mb-4 text-[11px] font-black uppercase tracking-[0.28em] text-[#F28C5E]">
                  {eyebrow}
                </p>
                <h1 className="text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                  {title}{" "}
                  <span className="block pt-3 text-2xl text-[#E8622A] sm:text-3xl">
                    {hindiTitle}
                  </span>
                </h1>
                <p className="mt-6 max-w-3xl text-base leading-8 text-[#6B8E96] md:text-lg">
                  {description}
                </p>
              </div>
            </div>
            <StudioArt name={canonical.includes("/privacy-policy") ? "privacy" : "terms"} priority />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#english"
              className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm font-semibold text-white hover:border-[#F28C5E]/50 hover:text-[#F28C5E] transition-colors"
            >
              English
            </a>
            <a
              href="#hindi"
              className="rounded-full border border-white/10 bg-white/[0.08] px-4 py-2 text-sm font-semibold text-white hover:border-[#F28C5E]/50 hover:text-[#F28C5E] transition-colors"
            >
              Hindi
            </a>
            <a
              href="#contents"
              className="rounded-full border border-[#E8622A]/35 bg-[#E8622A]/12 px-4 py-2 text-sm font-semibold text-[#F28C5E] hover:bg-[#E8622A]/20 transition-colors"
            >
              Contents
            </a>
          </div>

          <dl className="mt-10 grid gap-4 text-sm sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <dt className="text-[#6B8E96]">Effective Date</dt>
              <dd className="mt-1 font-bold text-white">June 1, 2025</dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <dt className="text-[#6B8E96]">Last Updated</dt>
              <dd className="mt-1 font-bold text-white">{updatedLabel}</dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <dt className="text-[#6B8E96]">Canonical</dt>
              <dd className="mt-1 break-all font-bold text-white">
                {canonical}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-y border-white/10 bg-[#2A4A52]" id="contents">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[280px_1fr] lg:px-8">
          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <p className="mb-4 text-[11px] font-black uppercase tracking-[0.24em] text-[#E8622A]">
              Internal Navigation
            </p>
            <ol className="space-y-2 text-sm text-[#6B8E96]">
              {sections.map((section, idx) => (
                <li key={`${section.id}-${idx}`}>
                  <a
                    href={`#${section.id}`}
                    className="block rounded-xl px-3 py-2 hover:bg-white/[0.06] hover:text-white transition-colors"
                  >
                    {idx + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <article className="space-y-6">
            <div id="english" className="sr-only">
              English legal content starts here.
            </div>
            <div id="hindi" className="sr-only">
              Hindi legal content is included with each section.
            </div>
            {sections.map((section, idx) => (
              <section
                key={`${section.id}-${idx}`}
                id={section.id}
                className="scroll-mt-28 rounded-2xl border border-white/10 bg-[#1A2E33]/70 p-6 shadow-2xl shadow-black/10 md:p-8"
              >
                <p className="mb-3 text-[10px] font-black uppercase tracking-[0.22em] text-[#E8622A]">
                  Section {idx + 1}
                </p>
                <h2 className="text-2xl font-black text-[#F28C5E] md:text-3xl">
                  {section.title}
                </h2>
                {section.hindiTitle && (
                  <p className="mt-2 text-lg font-semibold text-white/80">
                    {section.hindiTitle}
                  </p>
                )}
                <div className="mt-5 space-y-4 text-[15px] leading-7 text-[#D6E0E2]">
                  {section.body.map((paragraph, paragraphIdx) => (
                    <p key={`${section.id}-p-${paragraphIdx}`}>{paragraph}</p>
                  ))}
                </div>
                {section.items?.length > 0 && (
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {section.items.map((item, itemIdx) => (
                      <li
                        key={`${item.label}-${itemIdx}`}
                        className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                      >
                        <h3 className="font-bold text-white">{item.label}</h3>
                        <p className="mt-1 text-sm leading-6 text-[#6B8E96]">
                          {item.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            <section className="rounded-2xl border border-[#E8622A]/30 bg-[#E8622A]/10 p-6 md:p-8">
              <h2 className="text-2xl font-black text-white">Need Help?</h2>
              <p className="mt-3 text-[#FEF0E9]">
                For questions about this document, contact Kraviona at{" "}
                <a
                  className="font-bold text-white underline-offset-4 hover:underline"
                  href="mailto:contact@kraviona.com"
                >
                  contact@kraviona.com
                </a>{" "}
                or visit the contact page.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="rounded-full bg-[#E8622A] px-5 py-3 text-sm font-bold text-white hover:bg-[#B84A1A] transition-colors"
                >
                  Contact Kraviona
                </Link>
                <Link
                  href={relatedHref}
                  className="rounded-full border border-white/20 px-5 py-3 text-sm font-bold text-white hover:border-[#F28C5E] hover:text-[#F28C5E] transition-colors"
                >
                  {relatedLabel}
                </Link>
                {pdfPath && (
                  <Link
                    href={pdfPath}
                    target="_blank"
                    className="rounded-full border border-white/20 px-5 py-3 text-sm font-bold text-white hover:border-[#F28C5E] hover:text-[#F28C5E] transition-colors"
                  >
                    {pdfLabel}
                  </Link>
                )}
              </div>
            </section>
          </article>
        </div>
      </section>
    </section>
  );
}
