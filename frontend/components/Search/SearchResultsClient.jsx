"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Layers,
  Mail,
  PhoneCall,
  Search,
  ThumbsDown,
  X,
} from "lucide-react";
import HighlightText from "./HighlightText";
import {
  clearRecentSearches,
  fetchSearchResults,
  fetchSearchSuggestions,
  getContentTypeLabel,
  getRecentSearches,
  saveRecentSearch,
  trackSearchInteraction,
} from "@/lib/searchApi";

const FILTER_TABS = [
  { id: "all", label: "All Results" },
  { id: "services", label: "Services" },
  { id: "articles", label: "Articles & Guides" },
  { id: "case-studies", label: "Case Studies & Solutions" },
  { id: "pages", label: "Pages & Company" },
];

function ContentTypeIcon({ contentType = "", size = 12.5, strokeWidth = 2 }) {
  switch (contentType) {
    case "service":
    case "service-hub":
      return <Layers size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "article":
    case "news":
      return <BookOpen size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "case-study":
    case "solution":
      return <Briefcase size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "category":
      return <Compass size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    default:
      return <FileText size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}

function ResultCard({ item, query, index, dataMeta }) {

  const handleClick = () => {
    if (!query) return;
    trackSearchInteraction({
      eventType: "click",
      query,
      intent: dataMeta?.intent || "general",
      clickedUrl: item.url,
      clickedTitle: item.title,
      clickedType: item.contentType,
      clickedPosition: index + 1,
      fallbackUsed: Boolean(dataMeta?.fallbackUsed),
      fallbackLevel: Number(dataMeta?.fallbackLevel || 0),
      totalResults: Number(dataMeta?.totalResults || 0),
    });
  };

  return (
    <Link
      href={item.url}
      onClick={handleClick}
      className="group flex flex-col justify-between gap-4 rounded-[8px] border border-[#E8E4DE] bg-[#FEFCF9] p-4 transition-colors hover:border-[#2D6E7A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A] sm:flex-row sm:items-start sm:p-5"
    >
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#EAF3F5] px-2 py-0.5 text-[11.5px] font-semibold text-[#2D6E7A]">
            <ContentTypeIcon contentType={item.contentType} size={12.5} strokeWidth={2} />
            {getContentTypeLabel(item.contentType)}
          </span>
          {item.category ? (
            <span className="text-[12px] font-medium text-[#5A7A82]">{item.category}</span>
          ) : null}
          <span className="hidden text-[11.5px] text-[#5A7A82]/75 sm:inline">{item.url}</span>
        </div>

        <h3 className="text-[16.5px] font-bold leading-snug text-[#1A3840] transition-colors group-hover:text-[#2D6E7A] sm:text-[17.5px]">
          <HighlightText text={item.title} terms={item.matchedTerms || []} />
        </h3>

        {item.snippet || item.description ? (
          <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[#5A7A82]">
            <HighlightText
              text={item.snippet || item.description}
              terms={item.matchedTerms || []}
            />
          </p>
        ) : null}

        {Array.isArray(item.faqs) && item.faqs.length > 0 ? (
          <p className="mt-2.5 truncate border-t border-[#E8E4DE]/70 pt-2 text-[12.5px] text-[#5A7A82]">
            <span className="font-semibold text-[#1A3840]">FAQ: </span>
            {item.faqs[0].question}
          </p>
        ) : null}
      </div>

      {item.thumbnail ? (
        <div className="relative hidden h-20 w-32 shrink-0 overflow-hidden rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] sm:block">
          <Image
            src={item.thumbnail}
            alt={item.title}
            fill
            sizes="128px"
            loading="lazy"
            unoptimized
            className="object-cover"
          />
        </div>
      ) : null}
    </Link>
  );
}

function SectionBlock({ title, subtitle, items, query, dataMeta }) {
  if (!items || !items.length) return null;
  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex items-baseline justify-between border-b border-[#E8E4DE] pb-2">
        <h2 className="text-[16px] font-bold tracking-tight text-[#1A3840] sm:text-[17.5px]">
          {title}
        </h2>
        {subtitle ? (
          <span className="text-[12px] font-medium text-[#5A7A82]">{subtitle}</span>
        ) : null}
      </div>
      <div className="grid gap-3">
        {items.map((item, idx) => (
          <ResultCard
            key={`${title}-${item.id || item.url}-${idx}`}
            item={item}
            query={query}
            index={idx}
            dataMeta={dataMeta}
          />
        ))}
      </div>
    </section>
  );
}

export default function SearchResultsClient({
  initialQuery = "",
  initialType = "all",
  initialData = null,
}) {
  const router = useRouter();
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const [inputValue, setInputValue] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [activeType, setActiveType] = useState(initialType || "all");
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [recent, setRecent] = useState([]);

  const [suggestions, setSuggestions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedSugIdx, setHighlightedSugIdx] = useState(-1);
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setRecent(initialQuery ? saveRecentSearch(initialQuery) : getRecentSearches()));
    return () => cancelAnimationFrame(frame);
  }, [initialQuery]);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced live autocomplete suggestions
  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const trimmed = inputValue.trim();
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchSearchSuggestions({
          q: trimmed,
          limit: 6,
          signal: controller.signal,
        });
        setSuggestions(res?.suggestions || []);
        setHighlightedSugIdx(-1);
      } catch {
        // Silent fallback for autocomplete
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [inputValue, dropdownOpen]);

  const executeSearch = useCallback(
    async (nextQuery, nextType = activeType, nextPage = 1, append = false) => {
      const clean = (nextQuery || "").trim();
      if (append) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg("");
      setDropdownOpen(false);

      if (clean && nextPage === 1) {
        setRecent(saveRecentSearch(clean));
        setFeedbackSent(false);
      }

      const urlParams = new URLSearchParams();
      if (clean) urlParams.set("q", clean);
      if (nextType && nextType !== "all") urlParams.set("type", nextType);
      const nextHref = urlParams.toString() ? `/search?${urlParams.toString()}` : "/search";
      router.replace(nextHref, { scroll: false });

      try {
        const result = await fetchSearchResults({
          q: clean,
          page: nextPage,
          limit: 12,
          type: nextType,
        });
        setActiveQuery(clean);
        setActiveType(nextType);
        setData((prev) => {
          if (append && prev) {
            const seen = new Set(prev.results.map((r) => r.url));
            const extra = (result.results || []).filter((r) => !seen.has(r.url));
            return {
              ...result,
              results: [...prev.results, ...extra],
            };
          }
          return result;
        });
      } catch {
        setErrorMsg(
          "We had trouble refreshing results right now. Try searching again or contact our team directly.",
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeType, router],
  );

  // Sync if URL props change via browser back/forward
  useEffect(() => {
    if (!initialData) {
      const frame = requestAnimationFrame(() => executeSearch(initialQuery, initialType, 1, false));
      return () => cancelAnimationFrame(frame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (dropdownOpen && highlightedSugIdx >= 0 && suggestions[highlightedSugIdx]) {
      const chosen = suggestions[highlightedSugIdx];
      setDropdownOpen(false);
      router.push(chosen.url);
      return;
    }
    executeSearch(inputValue, activeType, 1, false);
  };

  const handleInputKeyDown = (e) => {
    if (!dropdownOpen || !suggestions.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedSugIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedSugIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  };

  const handleNoUsefulResult = () => {
    if (feedbackSent) return;
    setFeedbackSent(true);
    trackSearchInteraction({
      eventType: "no_useful_result",
      query: activeQuery || inputValue || "empty",
      intent: data?.intent || "general",
      fallbackUsed: Boolean(data?.fallbackUsed),
      fallbackLevel: Number(data?.fallbackLevel || 0),
      totalResults: Number(data?.totalResults || 0),
    });
  };

  const sections = data?.sections || {};
  const showStructuredSections = useMemo(() => {
    return activeType === "all" && (data?.page || 1) === 1;
  }, [activeType, data?.page]);

  return (
    <div className="min-h-screen bg-[#F7F5F1] pb-16 pt-[78px] lg:pt-[86px]">
      {/* Clean Navy Search Header */}
      <div className="border-b border-[#E8E4DE] bg-[#1A3840] py-10 text-white sm:py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#EAF3F5]/80">
            Kraviona Search
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold tracking-tight text-white sm:text-[34px]">
            {activeQuery
              ? `Search results for "${activeQuery}"`
              : "Search services, solutions, guides, and case studies"}
          </h1>
          <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-[#EAF3F5]/85">
            Ask in plain English or search by service, technology, SEO goal, or topic.
          </p>

          {/* Search Form with Autocomplete */}
          <div ref={dropdownRef} className="relative mt-6 max-w-3xl">
            <form
              onSubmit={handleSubmit}
              role="search"
              aria-label="Site search"
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  size={18}
                  strokeWidth={2}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A7A82]"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="search"
                  value={inputValue}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setDropdownOpen(true);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Try: website for my business, rank on Google, AI automation..."
                  aria-label="Search query"
                  className="h-12 w-full rounded-[6px] border border-[#E8E4DE] bg-[#FEFCF9] pl-10 pr-10 text-[15px] text-[#1A3840] placeholder:text-[#5A7A82]/75 focus:border-[#2D6E7A] focus:outline-none focus:ring-2 focus:ring-[#2D6E7A]/35"
                />
                {inputValue ? (
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue("");
                      setDropdownOpen(true);
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#5A7A82] hover:bg-[#F7F5F1] hover:text-[#1A3840]"
                  >
                    <X size={16} strokeWidth={2} />
                  </button>
                ) : null}
              </div>

              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[#C85A3C] px-6 text-[14.5px] font-bold text-white transition-colors hover:bg-[#B04D31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                Search
                <ArrowRight size={16} strokeWidth={2.2} />
              </button>
            </form>

            {/* Live Autocomplete Dropdown */}
            {dropdownOpen && suggestions.length > 0 ? (
              <div
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 top-[54px] z-30 overflow-hidden rounded-[6px] border border-[#E8E4DE] bg-[#FEFCF9] shadow-xl"
              >
                {suggestions.map((sug, idx) => (
                  <button
                    key={`${sug.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      router.push(sug.url);
                    }}
                    onMouseEnter={() => setHighlightedSugIdx(idx)}
                    className={`flex w-full items-center justify-between gap-3 border-b border-[#E8E4DE]/60 px-4 py-2.5 text-left text-[14px] last:border-0 ${
                      idx === highlightedSugIdx ? "bg-[#EAF3F5]" : "hover:bg-[#F7F5F1]"
                    }`}
                  >
                    <span className="truncate font-medium text-[#1A3840]">{sug.text}</span>
                    <span className="shrink-0 rounded-[4px] bg-[#F7F5F1] px-2 py-0.5 text-[11px] font-semibold text-[#2D6E7A]">
                      {getContentTypeLabel(sug.contentType)}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Suggested Searches Strip */}
          {Array.isArray(data?.suggestedSearches) && data.suggestedSearches.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-[#EAF3F5]/75">Suggested searches:</span>
              {data.suggestedSearches.slice(0, 5).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setInputValue(term);
                    executeSearch(term, "all", 1, false);
                  }}
                  className="rounded-[5px] border border-white/20 bg-white/10 px-2.5 py-1 text-[12px] font-medium text-[#FEFCF9] transition-colors hover:bg-white/20"
                >
                  {term}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="mx-auto mt-8 max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Recent Searches & Filter Tabs */}
        {recent.length > 0 ? (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5A7A82]">
              <Clock size={13} strokeWidth={2} />
              Recent:
            </span>
            {recent.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setInputValue(term);
                  executeSearch(term, activeType, 1, false);
                }}
                className="rounded-[5px] border border-[#E8E4DE] bg-[#FEFCF9] px-2.5 py-1 text-[12.5px] font-medium text-[#1A3840] transition-colors hover:border-[#2D6E7A] hover:bg-[#EAF3F5]"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                clearRecentSearches();
                setRecent([]);
              }}
              className="ml-1 text-[12px] font-medium text-[#2D6E7A] hover:underline"
            >
              Clear history
            </button>
          </div>
        ) : null}

        {/* Category / Content Type Tabs */}
        <div
          className="mb-6 flex flex-wrap items-center gap-2 border-b border-[#E8E4DE] pb-4"
          role="tablist"
          aria-label="Filter search results by type"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => executeSearch(activeQuery, tab.id, 1, false)}
                className={`rounded-[6px] px-3.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A] ${
                  active
                    ? "bg-[#1A3840] text-white"
                    : "border border-[#E8E4DE] bg-[#FEFCF9] text-[#1A3840] hover:border-[#2D6E7A] hover:bg-[#EAF3F5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          {data && !loading ? (
            <span className="ml-auto text-[13px] font-medium text-[#5A7A82]">
              {data.totalResults} {data.totalResults === 1 ? "result" : "results"} ·{" "}
              <span className="text-[#1A3840]">{data.intentLabel}</span>
            </span>
          ) : null}
        </div>

        {/* Smart Fallback / Typo Banner */}
        {activeQuery && data?.fallbackUsed && !loading ? (
          <div className="mb-6 rounded-[8px] border border-[#2D6E7A]/30 bg-[#EAF3F5] p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-[14.5px] font-semibold text-[#1A3840]">
                  {data.fallbackMessage}
                </p>
                {data.correctedQuery ? (
                  <p className="mt-1 text-[13px] text-[#5A7A82]">
                    Showing matches closely related to{" "}
                    <span className="font-semibold text-[#1A3840]">
                      &ldquo;{data.correctedQuery}&rdquo;
                    </span>
                    .
                  </p>
                ) : null}
              </div>
              <Link
                href="/contact"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] bg-[#1A3840] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#2D6E7A]"
              >
                <PhoneCall size={14} strokeWidth={2} />
                Free Consultation
              </Link>
            </div>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="mb-6 rounded-[8px] border border-[#B54629]/30 bg-[#FEFCF9] p-4 text-[14px] text-[#B54629]">
            {errorMsg}
          </div>
        ) : null}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading search results">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="animate-pulse rounded-[8px] border border-[#E8E4DE] bg-[#FEFCF9] p-5"
              >
                <div className="mb-2.5 h-3.5 w-28 rounded bg-[#E8E4DE]" />
                <div className="mb-2 h-5 w-2/3 rounded bg-[#E8E4DE]" />
                <div className="h-4 w-full rounded bg-[#E8E4DE]/70" />
              </div>
            ))}
          </div>
        ) : showStructuredSections ? (
          /* Multi-Section Organized Experience */
          <div className="space-y-10">
            <SectionBlock
              title="Best Matches"
              subtitle={activeQuery ? "Highest relevance" : "Popular across Kraviona"}
              items={sections.bestMatches}
              query={activeQuery}
              dataMeta={data}
            />

            <SectionBlock
              title="Relevant Services"
              subtitle="Verified capabilities"
              items={sections.relevantServices}
              query={activeQuery}
              dataMeta={data}
            />

            <SectionBlock
              title="Related Articles"
              subtitle="Engineering & SEO guides"
              items={sections.relatedArticles}
              query={activeQuery}
              dataMeta={data}
            />

            <SectionBlock
              title="Case Studies"
              subtitle="Solutions & architecture"
              items={sections.caseStudies}
              query={activeQuery}
              dataMeta={data}
            />

            <SectionBlock
              title="Recommended Resources"
              subtitle="Pages, topics & FAQs"
              items={sections.recommendedResources}
              query={activeQuery}
              dataMeta={data}
            />

            {/* Show remaining paginated results if Load More expanded beyond initial sections */}
            {(data?.results || []).length > 12 ? (
              <SectionBlock
                title="More Matching Pages"
                subtitle={`${data.results.length} total loaded`}
                items={data.results.slice(12)}
                query={activeQuery}
                dataMeta={data}
              />
            ) : null}
          </div>
        ) : (
          /* Filtered Single-Category View */
          <div className="space-y-3">
            {(data?.results || []).map((item, idx) => (
              <ResultCard
                key={`${item.id || item.url}-${idx}`}
                item={item}
                query={activeQuery}
                index={idx}
                dataMeta={data}
              />
            ))}
          </div>
        )}

        {/* Load More Pagination */}
        {!loading && data?.hasMore ? (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => executeSearch(activeQuery, activeType, (data.page || 1) + 1, true)}
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#1A3840] bg-[#FEFCF9] px-6 py-2.5 text-[14px] font-semibold text-[#1A3840] transition-colors hover:bg-[#1A3840] hover:text-white disabled:opacity-60"
            >
              {loadingMore ? "Loading more..." : "Load More Results"}
            </button>
          </div>
        ) : null}

        {/* Level 7 Consultation & Feedback Strip (Zero Dead-End Guarantee) */}
        <div className="mt-12 rounded-[8px] border border-[#E8E4DE] bg-[#FEFCF9] p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#2D6E7A]">
                Direct Engineering Guidance
              </p>
              <h2 className="mt-1 text-[20px] font-bold text-[#1A3840]">
                Book a Free 30-Minute Consultation with Kraviona
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#5A7A82]">
                Want help choosing the right architecture, AI automation plan, or technical SEO
                roadmap? Talk directly with Kraviona Tech Solutions in East Delhi serving Noida,
                Delhi NCR, and remote teams.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-[13px] font-medium text-[#1A3840]">
                <a
                  href="mailto:contact@kraviona.com"
                  className="inline-flex items-center gap-1.5 hover:text-[#2D6E7A]"
                >
                  <Mail size={14} strokeWidth={2} />
                  contact@kraviona.com
                </a>
                <a
                  href="tel:+919608553167"
                  className="inline-flex items-center gap-1.5 hover:text-[#2D6E7A]"
                >
                  <PhoneCall size={14} strokeWidth={2} />
                  +91 96085 53167
                </a>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 md:items-end">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#B54629] px-5 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#9C3B21]"
              >
                Start Your Project
                <ArrowRight size={15} strokeWidth={2.2} />
              </Link>
              {activeQuery ? (
                <button
                  type="button"
                  onClick={handleNoUsefulResult}
                  disabled={feedbackSent}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#5A7A82] transition-colors hover:text-[#1A3840] disabled:text-[#2D6E7A]"
                >
                  {feedbackSent ? (
                    <>
                      <CheckCircle2 size={13.5} strokeWidth={2} />
                      Feedback recorded — thank you
                    </>
                  ) : (
                    <>
                      <ThumbsDown size={13.5} strokeWidth={2} />
                      Didn&rsquo;t find what you needed? Let us know
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
