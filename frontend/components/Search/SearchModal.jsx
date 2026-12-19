"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Clock,
  Compass,
  CornerDownLeft,
  FileText,
  Layers,
  PhoneCall,
  Search,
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

function ContentTypeIcon({ contentType = "", size = 15, strokeWidth = 1.9, className = "" }) {
  switch (contentType) {
    case "service":
    case "service-hub":
      return <Layers size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    case "article":
    case "news":
      return <BookOpen size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    case "case-study":
    case "solution":
      return <Briefcase size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    case "category":
      return <Compass size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    default:
      return <FileText size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
  }
}

export default function SearchModal({ isOpen, onClose, initialQuery = "" }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  const [query, setQuery] = useState(initialQuery || "");
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(false);
  const [suggestionsData, setSuggestionsData] = useState({
    suggestions: [],
    suggestedSearches: [
      "Website Development",
      "Technical SEO & GEO",
      "AI Automation & Agents",
      "AI Chatbot & RAG",
      "SaaS & Backend Architecture",
      "Pricing & Free Consultation",
    ],
  });
  const [searchData, setSearchData] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!initialQuery) return;
    const frame = requestAnimationFrame(() => setQuery(initialQuery));
    return () => cancelAnimationFrame(frame);
  }, [initialQuery]);

  // Manage body scroll, initial focus, and focus restoration
  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;


    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = window.requestAnimationFrame(() => {
      setRecent(getRecentSearches());
      setActiveIndex(-1);
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current instanceof HTMLElement && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  // Debounced live search & contextual autocomplete
  useEffect(() => {
    if (!isOpen) return undefined;
    const trimmed = query.trim();

    const controller = new AbortController();
    const frame = requestAnimationFrame(() => {
      setErrorMsg("");
      if (!trimmed) setSearchData(null);
      setLoading(true);
    });

    if (!trimmed) {
      fetchSearchSuggestions({ q: "", limit: 6, signal: controller.signal })
        .then((res) => {
          setSuggestionsData({
            suggestions: res.suggestions || [],
            suggestedSearches: res.suggestedSearches || [],
          });
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            setErrorMsg("");
          }
        })
        .finally(() => setLoading(false));
      return () => { cancelAnimationFrame(frame); controller.abort(); };
    }

    const timer = window.setTimeout(async () => {
      try {
        const [searchRes, sugRes] = await Promise.all([
          fetchSearchResults({ q: trimmed, page: 1, limit: 7, signal: controller.signal }),
          fetchSearchSuggestions({ q: trimmed, limit: 5, signal: controller.signal }),
        ]);
        setSearchData(searchRes);
        setSuggestionsData({
          suggestions: sugRes?.suggestions || [],
          suggestedSearches: sugRes?.suggestedSearches || [],
        });
        setActiveIndex(-1);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setErrorMsg("Search is temporarily slow. Press Enter to view the full search page.");
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, query]);

  const displayedResults = useMemo(() => {
    if (query.trim()) {
      return searchData?.results || [];
    }
    return (suggestionsData.suggestions || []).map((s, idx) => ({
      id: `sug-${idx}-${s.url}`,
      title: s.text,
      url: s.url,
      contentType: s.contentType,
      category: s.category,
      description: "",
      matchedTerms: [],
    }));
  }, [query, searchData, suggestionsData]);

  const navigateToSearchPage = useCallback(
    (targetQuery) => {
      const clean = (targetQuery ?? query).trim();
      if (clean) {
        setRecent(saveRecentSearch(clean));
      }
      onClose();
      router.push(clean ? `/search?q=${encodeURIComponent(clean)}` : "/search");
    },
    [query, onClose, router],
  );

  const navigateToResult = useCallback(
    (item, position = 0) => {
      const clean = query.trim();
      if (clean) {
        setRecent(saveRecentSearch(clean));
        trackSearchInteraction({
          eventType: "click",
          query: clean,
          intent: searchData?.intent || "general",
          clickedUrl: item.url,
          clickedTitle: item.title,
          clickedType: item.contentType,
          clickedPosition: position + 1,
          fallbackUsed: Boolean(searchData?.fallbackUsed),
          fallbackLevel: Number(searchData?.fallbackLevel || 0),
          totalResults: Number(searchData?.totalResults || 0),
        });
      }
      onClose();
      router.push(item.url);
    },
    [query, searchData, onClose, router],
  );

  // Keyboard navigation (Esc, ArrowUp, ArrowDown, Enter)
  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!displayedResults.length) return;
      setActiveIndex((prev) => (prev + 1) % displayedResults.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!displayedResults.length) return;
      setActiveIndex((prev) => (prev <= 0 ? displayedResults.length - 1 : prev - 1));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && displayedResults[activeIndex]) {
        navigateToResult(displayedResults[activeIndex], activeIndex);
      } else {
        navigateToSearchPage(query);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center bg-[#1A3840]/60 px-3 pt-4 backdrop-blur-[2px] sm:px-6 sm:pt-14 md:pt-20"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search Kraviona"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[8px] border border-[#E8E4DE] bg-[#FEFCF9] shadow-2xl"
      >
        {/* Top Search Input Row */}
        <div className="flex items-center gap-3 border-b border-[#E8E4DE] bg-[#FEFCF9] px-4 py-3.5 sm:px-5">
          <Search size={19} strokeWidth={2} className="shrink-0 text-[#2D6E7A]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services, AI automation, SEO, case studies, or ask a question..."
            aria-label="Search Kraviona website"
            aria-autocomplete="list"
            aria-controls="kraviona-modal-results"
            aria-activedescendant={
              activeIndex >= 0 && displayedResults[activeIndex]
                ? `modal-search-opt-${activeIndex}`
                : undefined
            }
            className="w-full min-w-0 bg-transparent text-[15px] text-[#1A3840] placeholder:text-[#5A7A82]/75 focus:outline-none sm:text-[15.5px]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[#5A7A82] transition-colors hover:bg-[#F7F5F1] hover:text-[#1A3840] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]"
            >
              <X size={17} strokeWidth={2} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search modal"
            className="hidden shrink-0 rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] px-2.5 py-1 text-[11.5px] font-semibold text-[#5A7A82] transition-colors hover:text-[#1A3840] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A] sm:inline-flex"
          >
            Esc
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] text-[#1A3840] sm:hidden"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          id="kraviona-modal-results"
          role="listbox"
          className="flex-1 overflow-y-auto px-4 py-4 sm:px-5"
        >
          {/* Fallback / Typo Notice */}
          {query.trim() && searchData?.fallbackUsed && !loading ? (
            <div className="mb-3.5 rounded-[6px] border border-[#2D6E7A]/25 bg-[#EAF3F5] px-3.5 py-2.5 text-[13px] text-[#1A3840]">
              <p className="font-medium leading-snug">{searchData.fallbackMessage}</p>
            </div>
          ) : null}

          {errorMsg ? (
            <p className="mb-3 text-[13px] text-[#B54629]">{errorMsg}</p>
          ) : null}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="space-y-2.5" aria-busy="true" aria-label="Searching">
              {[0, 1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="animate-pulse rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1]/70 p-3.5"
                >
                  <div className="mb-2 h-3 w-24 rounded bg-[#E8E4DE]" />
                  <div className="mb-1.5 h-4 w-3/4 rounded bg-[#E8E4DE]" />
                  <div className="h-3 w-full rounded bg-[#E8E4DE]/70" />
                </div>
              ))}
            </div>
          ) : query.trim() ? (
            <>
              {/* Intent & Result Count Header */}
              {searchData ? (
                <div className="mb-2.5 flex items-center justify-between text-[12px] font-medium text-[#5A7A82]">
                  <span>
                    {searchData.intentLabel} ({searchData.totalResults} found)
                  </span>
                  {searchData.correctedQuery ? (
                    <span className="text-[#2D6E7A]">
                      Matched: &ldquo;{searchData.correctedQuery}&rdquo;
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-1.5">
                {displayedResults.map((item, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id || `${item.url}-${idx}`}
                      id={`modal-search-opt-${idx}`}
                      role="option"
                      aria-selected={active}
                      type="button"
                      onClick={() => navigateToResult(item, idx)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-start gap-3 rounded-[6px] border px-3.5 py-3 text-left transition-colors ${
                        active
                          ? "border-[#2D6E7A] bg-[#EAF3F5]/65"
                          : "border-transparent hover:border-[#E8E4DE] hover:bg-[#F7F5F1]/80"
                      }`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] text-[#2D6E7A]">
                        <ContentTypeIcon contentType={item.contentType} size={15} strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[14.5px] font-semibold text-[#1A3840]">
                            <HighlightText
                              text={item.title}
                              terms={item.matchedTerms || []}
                            />
                          </span>
                          <span className="rounded-[4px] bg-[#EAF3F5] px-1.5 py-0.5 text-[11px] font-semibold text-[#2D6E7A]">
                            {getContentTypeLabel(item.contentType)}
                          </span>
                        </span>
                        {item.snippet || item.description ? (
                          <span className="mt-1 line-clamp-2 block text-[13px] leading-relaxed text-[#5A7A82]">
                            <HighlightText
                              text={item.snippet || item.description}
                              terms={item.matchedTerms || []}
                            />
                          </span>
                        ) : null}
                      </span>
                      <ArrowRight
                        size={15}
                        strokeWidth={2}
                        className={`mt-1 shrink-0 transition-transform ${
                          active ? "translate-x-0.5 text-[#2D6E7A]" : "text-[#5A7A82]/60"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Direct Consultation Fallback Card */}
              {searchData?.fallbackUsed ? (
                <div className="mt-4 flex flex-col justify-between gap-3 rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] p-3.5 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#1A3840]">
                      Need help scoping a specific goal?
                    </p>
                    <p className="text-[12.5px] text-[#5A7A82]">
                      Book a free 30-minute consultation with our engineering team.
                    </p>
                  </div>
                  <Link
                    href="/contact"
                    onClick={onClose}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] bg-[#B54629] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#9C3B21]"
                  >
                    <PhoneCall size={14} strokeWidth={2} />
                    Talk to Kraviona
                  </Link>
                </div>
              ) : null}
            </>
          ) : (
            /* Empty Query State: Recent Searches + Suggested Searches + Popular Destinations */
            <div className="space-y-5">
              {recent.length > 0 ? (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#5A7A82]">
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentSearches();
                        setRecent([]);
                      }}
                      className="text-[12px] font-medium text-[#2D6E7A] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] px-3 py-1.5 text-[13px] font-medium text-[#1A3840] transition-colors hover:border-[#2D6E7A] hover:bg-[#EAF3F5]"
                      >
                        <Clock size={13} strokeWidth={1.9} className="text-[#5A7A82]" />
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-[#5A7A82]">
                  Suggested Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {(suggestionsData.suggestedSearches || []).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="rounded-[6px] border border-[#E8E4DE] bg-[#FEFCF9] px-3 py-1.5 text-[13px] font-medium text-[#1A3840] transition-colors hover:border-[#2D6E7A] hover:bg-[#EAF3F5]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              {displayedResults.length > 0 ? (
                <div>
                  <p className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-[#5A7A82]">
                    Popular Capabilities
                  </p>
                  <div className="space-y-1">
                    {displayedResults.map((item, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.id || `${item.url}-${idx}`}
                          id={`modal-search-opt-${idx}`}
                          role="option"
                          aria-selected={active}
                          type="button"
                          onClick={() => navigateToResult(item, idx)}
                          onMouseEnter={() => setActiveIndex(idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2.5 text-left transition-colors ${
                            active ? "bg-[#EAF3F5]" : "hover:bg-[#F7F5F1]"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <ContentTypeIcon
                              contentType={item.contentType}
                              size={15}
                              strokeWidth={1.9}
                              className="shrink-0 text-[#2D6E7A]"
                            />
                            <span className="truncate text-[14px] font-medium text-[#1A3840]">
                              {item.title}
                            </span>
                          </span>
                          <span className="shrink-0 rounded-[4px] bg-[#F7F5F1] px-2 py-0.5 text-[11px] font-semibold text-[#5A7A82]">
                            {getContentTypeLabel(item.contentType)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E4DE] bg-[#F7F5F1] px-4 py-2.5 sm:px-5">
          <div className="hidden items-center gap-4 text-[11.5px] text-[#5A7A82] sm:flex">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[#E8E4DE] bg-[#FEFCF9] px-1.5 py-0.5 font-mono text-[10.5px]">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft size={12} strokeWidth={2} />
              Select
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-[#E8E4DE] bg-[#FEFCF9] px-1.5 py-0.5 font-mono text-[10.5px]">
                Esc
              </kbd>
              Close
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigateToSearchPage(query)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-[6px] bg-[#1A3840] px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#2D6E7A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]"
          >
            {query.trim() ? `View all results for "${query.trim()}"` : "Open Search Page"}
            <ArrowRight size={13.5} strokeWidth={2.1} />
          </button>
        </div>
      </div>
    </div>
  );
}
