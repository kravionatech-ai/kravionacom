import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Linkedin } from "lucide-react";
import { API_URL } from "@/utils/api";

const findSocialUrl = (links, platform) =>
  Array.isArray(links)
    ? links.find((link) =>
        String(link?.name || "").toLowerCase().includes(platform),
      )?.url || ""
    : "";

async function getFounder() {
  try {
    const response = await fetch(`${API_URL}/public/team?featured=true`, {
      next: { revalidate: 60, tags: ["team"] },
    });
    if (!response.ok) return null;

    const data = await response.json();
    return Array.isArray(data?.data) ? data.data[0] || null : null;
  } catch {
    return null;
  }
}

export default async function TeamSection() {
  const founder = await getFounder();

  if (!founder) return null;

  const linkedin = findSocialUrl(founder.socialLinks, "linkedin");
  const initial = founder.name?.trim()?.charAt(0)?.toUpperCase() || "K";

  return (
    <section className="relative overflow-hidden bg-primary-tint py-14 md:py-16 font-sans">
      <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative mx-auto max-w-5xl px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
            <span className="h-px w-6 bg-accent-dark" />
            Founder Spotlight
            <span className="h-px w-6 bg-accent-dark" />
          </span>

          <h2 className="mt-3 text-3xl font-black tracking-tight text-dark sm:text-4xl">
            Meet the leadership behind{" "}
            <span className="font-serif italic font-medium text-accent-dark">
              Kraviona.
            </span>
          </h2>
        </div>

        <div className="mx-auto grid max-w-4xl items-center gap-8 rounded-3xl border border-primary/15 bg-white p-6 shadow-card sm:p-10 md:grid-cols-[280px_1fr]">
          <div className="relative mx-auto w-full max-w-[280px]">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-primary shadow-md ring-1 ring-black/5">
              {founder.avatar ? (
                <Image
                  src={founder.avatar}
                  alt={`${founder.name} — ${founder.designation || "Founder"} at Kraviona Tech Solutions`}
                  fill
                  sizes="280px"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-7xl font-black text-white/80">
                  {initial}
                </span>
              )}
            </div>
          </div>

          <div className="text-center md:text-left">
            <p className="text-xs font-bold uppercase tracking-widest text-accent-dark">
              {founder.designation || "Founder & Lead Engineer"}
            </p>
            <h3 className="mt-1.5 text-2xl font-black text-dark sm:text-3xl">
              {founder.name}
            </h3>
            {founder.bio && (
              <p className="mt-4 text-sm leading-relaxed text-brand-muted sm:text-base">
                {founder.bio}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-accent-dark px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-95"
              >
                Work with the team
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/team"
                className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-surface px-4 py-2.5 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary-tint"
              >
                Full Team Directory
              </Link>
              {linkedin && (
                <a
                  href={linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${founder.name} on LinkedIn`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 bg-surface text-primary transition hover:bg-primary hover:text-white"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
