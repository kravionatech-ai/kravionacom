"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useGlobalSearch } from "@/components/Search/SearchProvider";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  Cloud,
  Code2,
  Database,
  FolderKanban,
  Gauge,
  Grid3X3,
  Headphones,
  Layers3,
  Layout,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Newspaper,
  PackageCheck,
  Palette,
  Phone,
  Search,
  SearchCheck,
  ServerCog,
  ShoppingCart,
  Target,
  UserCheck,
  UsersRound,
  Workflow,
  X,
} from "lucide-react";

// ── Data ──────────────────────────────────────────────────────────────────
const SERVICE_CATEGORIES = [
  {
    label: "Web & Software",
    color: "text-primary",
    hubHref: "/services/web-development",
    services: [
      { name: "Custom Web Applications", path: "/services/web-app-development", desc: "Custom web apps & client portals", Icon: Layout },
      { name: "Next.js Development", path: "/services/nextjs-development", desc: "App Router & SSR performance", Icon: Code2 },
      { name: "MERN Stack Development", path: "/services/mern-stack-development", desc: "MongoDB, Express, React & Node.js", Icon: Layers3 },
      { name: "Full-Stack Development", path: "/services/full-stack-development", desc: "End-to-end engineering delivery", Icon: Code2 },
      { name: "React.js Development", path: "/services/react-development", desc: "Dynamic React frontends & UI", Icon: Code2 },
      { name: "Node.js Development", path: "/services/nodejs-development", desc: "Scalable APIs & backend services", Icon: ServerCog },
      { name: "UI/UX Design", path: "/services/ui-ux-design", desc: "Wireframes, Figma & design systems", Icon: Palette },
      { name: "Rapid Website Launch", path: "/instant-website-development-deployment", desc: "Scoped Next.js launch & deployment", Icon: Layout },
    ],
  },
  {
    label: "AI & Performance",
    color: "text-primary-light",
    hubHref: "/services/performance-ai",
    services: [
      { name: "AI Workflow Automation", path: "/services/ai-automation", desc: "Intelligent business workflows", Icon: Workflow },
      { name: "AI Chatbot Development", path: "/services/ai-chatbot-development", desc: "Human-grade support & RAG assistants", Icon: Headphones },
      { name: "Web Speed Optimization", path: "/services/web-performance-optimization", desc: "Core Web Vitals & improved speed", Icon: Gauge },
      { name: "Industry Solutions", path: "/solutions", desc: "Domain-tailored software systems", Icon: Building2 },
    ],
  },
  {
    label: "SaaS & Backend",
    color: "text-primary-hover",
    hubHref: "/services/backend-architecture",
    services: [
      { name: "SaaS Development", path: "/services/saas-development", desc: "Cloud SaaS platforms & MVPs", Icon: Cloud },
      { name: "Backend Development", path: "/services/backend-development", desc: "Secure server logic & microservices", Icon: ServerCog },
      { name: "API & Integrations", path: "/services/api-development", desc: "REST, GraphQL & third-party APIs", Icon: Cloud },
      { name: "Database Architecture", path: "/services/database-architecture", desc: "MongoDB, SQL & query optimization", Icon: Database },
    ],
  },
  {
    label: "E-Commerce",
    color: "text-accent-dark",
    hubHref: "/services/marketplace-seller",
    services: [
      { name: "E-Commerce Dev & Growth", path: "/services/ecommerce-development-marketing", desc: "Storefronts built to convert", Icon: ShoppingCart },
      { name: "Account Management", path: "/services/account-management", desc: "Amazon & Flipkart account care", Icon: BriefcaseBusiness },
      { name: "Product Cataloging", path: "/services/cataloging", desc: "Listings, variations & enrichment", Icon: PackageCheck },
      { name: "Seller Accounting", path: "/services/accounting", desc: "Payout reconciliation & audits", Icon: BarChart3 },
      { name: "Marketplace Ads (PPC)", path: "/services/advertising", desc: "ROAS-focused ad campaigns", Icon: Target },
      { name: "Seller Training", path: "/services/seller-training", desc: "Hands-on seller coaching", Icon: UsersRound },
    ],
  },
  {
    label: "SEO & Marketing",
    color: "text-accent-dark",
    hubHref: "/services/branding-marketing",
    services: [
      { name: "Technical SEO & AEO", path: "/services/technical-seo", desc: "Crawlability, schema & AI search", Icon: SearchCheck },
      { name: "Digital Marketing", path: "/services/digital-marketing", desc: "SEO, paid search & growth strategy", Icon: Megaphone },
      { name: "Social Media Marketing", path: "/services/social-media-marketing", desc: "Audience growth & content campaigns", Icon: UsersRound },
      { name: "Email Marketing", path: "/services/email-marketing", desc: "Lifecycle automation & campaigns", Icon: Mail },
      { name: "Brand Identity Design", path: "/services/brand-identity", desc: "Logos, brand systems & guidelines", Icon: Award },
    ],
  },
];

const UNIQUE_SERVICE_PATHS = new Set(
  SERVICE_CATEGORIES.flatMap((cat) =>
    cat.services.map((s) => s.path).filter((p) => p.startsWith("/services/")),
  ),
);
const TOTAL_SERVICES = UNIQUE_SERVICE_PATHS.size;

const SIMPLE_MENUS = {
  Solutions: [
    { name: "Industry Solutions", path: "/solutions", desc: "FinTech, Healthcare, E-Commerce & SaaS", Icon: Building2 },
    { name: "Case Studies", path: "/case-studies", desc: "Real client results & architecture", Icon: FolderKanban },
    { name: "Work Gallery", path: "/gallery", desc: "Visual showcase of shipped work", Icon: Grid3X3 },
    { name: "Free Engineering Tools", path: "/tools", desc: "SEO header checker, AI cost & CWV checklist", Icon: Gauge },
  ],
  Blog: [
    { name: "All Blog Articles", path: "/blog", Icon: BookOpen },
    { name: "Tech & AI News", path: "/news", Icon: Newspaper },
    { name: "Browse Categories", path: "/category", Icon: Grid3X3 },
    { name: "MERN Stack Guides", path: "/category/mern-stack", Icon: Layers3 },
    { name: "Technical SEO Guides", path: "/category/technical-seo", Icon: SearchCheck },
    { name: "Web Performance", path: "/category/web-performance", Icon: Gauge },
    { name: "AI & Automation", path: "/category/ai-and-automation", Icon: UserCheck },
  ],
  Company: [
    { name: "About Kraviona", path: "/about", Icon: Building2 },
    { name: "Our Team", path: "/team", Icon: UsersRound },
    { name: "Careers", path: "/careers", Icon: BriefcaseBusiness },
    { name: "Contact Us", path: "/contact", Icon: MessageSquare },
  ],
};

const NAV_ITEMS = [
  { name: "Home", path: "/" },
  { name: "Services", path: "/services", mega: true },
  { name: "Solutions", dropdown: SIMPLE_MENUS.Solutions, path: "/solutions" },
  { name: "Pricing", path: "/pricing" },
  { name: "Blog", dropdown: SIMPLE_MENUS.Blog, path: "/blog" },
  { name: "Company", dropdown: SIMPLE_MENUS.Company, path: "/about" },
  { name: "Contact", path: "/contact" },
];
export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAcc, setMobileAcc] = useState(null);
  const [megaOpen, setMegaOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const { openSearch } = useGlobalSearch();
  const pathname = usePathname();
  const router = useRouter();
  const megaTimer = useRef(null);
  const dropTimer = useRef(null);
  const mobileDialogRef = useRef(null);
  const desktopTriggerRefs = useRef({});

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const prefetchPrimaryRoutes = () => {
      router.prefetch("/services");
      router.prefetch("/blog");
      router.prefetch("/pricing");
    };
    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(prefetchPrimaryRoutes, { timeout: 2500 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = window.setTimeout(prefetchPrimaryRoutes, 1200);
    return () => window.clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previouslyFocused = document.activeElement;
    const focusableSelector = [
      "a[href]", "button:not([disabled])", "input:not([disabled])",
      "select:not([disabled])", "textarea:not([disabled])", '[tabindex]:not([tabindex="-1"])',
    ].join(", ");
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        setMobileAcc(null);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(mobileDialogRef.current?.querySelectorAll(focusableSelector) || []);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    };
    const focusFrame = window.requestAnimationFrame(() => {
      mobileDialogRef.current?.querySelector(focusableSelector)?.focus();
    });
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [mobileOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const closeMobile = () => { setMobileOpen(false); setMobileAcc(null); };
  const closeMenus = () => {
    clearTimeout(megaTimer.current); clearTimeout(dropTimer.current);
    setMegaOpen(false); setOpenDropdown(null);
  };
  const onMegaEnter = () => {
    router.prefetch("/services");
    clearTimeout(megaTimer.current); setOpenDropdown(null); setMegaOpen(true);
  };
  const onMegaLeave = () => { megaTimer.current = setTimeout(() => setMegaOpen(false), 180); };
  const onDropEnter = (idx) => {
    router.prefetch(NAV_ITEMS[idx]?.path || "/blog");
    clearTimeout(dropTimer.current); setMegaOpen(false); setOpenDropdown(idx);
  };
  const onDropLeave = () => { dropTimer.current = setTimeout(() => setOpenDropdown(null), 150); };
  const toggleMega = () => {
    router.prefetch("/services");
    clearTimeout(megaTimer.current); clearTimeout(dropTimer.current);
    setOpenDropdown(null); setMegaOpen((c) => !c);
  };
  const toggleDropdown = (idx) => {
    router.prefetch(NAV_ITEMS[idx]?.path || "/blog");
    clearTimeout(megaTimer.current); clearTimeout(dropTimer.current);
    setMegaOpen(false); setOpenDropdown((c) => (c === idx ? null : idx));
  };
  const closeMenuAfterBlur = (event, menu) => {
    const menuItem = event.currentTarget;
    window.setTimeout(() => {
      if (menuItem.contains(document.activeElement)) return;
      if (menu === "mega") { setMegaOpen(false); return; }
      setOpenDropdown((c) => (c === menu ? null : c));
    }, 0);
  };
  const handleDesktopMenuKeyDown = (event) => {
    if (event.key !== "Escape" || (!megaOpen && openDropdown === null)) return;
    event.preventDefault();
    const triggerKey = megaOpen ? "services" : `dropdown-${openDropdown}`;
    const trigger = desktopTriggerRefs.current[triggerKey];
    closeMenus();
    window.requestAnimationFrame(() => trigger?.focus());
  };
  const setDesktopTriggerRef = (key) => (node) => {
    if (node) desktopTriggerRefs.current[key] = node;
    else delete desktopTriggerRefs.current[key];
  };
  const isActive = (item) => {
    if (!item?.path) return false;
    if (item.path === "/") return pathname === "/";
    if (item.dropdown) {
      return item.dropdown.some((sub) =>
        sub.path === "/" ? pathname === "/" : pathname.startsWith(sub.path),
      );
    }
    return pathname.startsWith(item.path);
  };
  return (
    <>
      <header
        className={`hidden xl:flex fixed top-0 left-0 z-50 isolate w-full items-center justify-between border-b
          px-8 xl:px-12 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
          ${
            scrolled
              ? "h-[68px] border-[#E8E4DE] bg-[#FEFCF9]/98 backdrop-blur-xl shadow-[0_4px_20px_rgba(26,56,64,0.06)]"
              : "h-[80px] border-[#E8E4DE]/80 bg-[#FEFCF9]/95 backdrop-blur-md shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
          }`}
      >
        <Link href="/" aria-label="Kraviona – Homepage" className="flex flex-shrink-0 items-center group py-1">
          <Image src="/full-logo.webp" alt="Kraviona – vision innovative development" width={160} height={52} priority sizes="160px" className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105" />
        </Link>

        <nav aria-label="Main navigation" className="mx-4 xl:mx-6 flex min-w-0 flex-1 justify-center" onKeyDown={handleDesktopMenuKeyDown}>
          <ul className="flex items-center gap-1 xl:gap-1.5">
            {NAV_ITEMS.map((item, idx) => {
              const active = isActive(item);
              if (item.mega)
                return (
                  <li key={item.name} className="relative" onMouseEnter={onMegaEnter} onMouseLeave={onMegaLeave} onBlur={(event) => closeMenuAfterBlur(event, "mega")}>
                    <button
                      id="desktop-services-trigger"
                      ref={setDesktopTriggerRef("services")}
                      type="button"
                      onClick={toggleMega}
                      aria-haspopup="true"
                      aria-expanded={megaOpen}
                      aria-controls="desktop-services-panel"
                      aria-current={active ? "page" : undefined}
                      className={`group flex items-center gap-1.5 rounded-[6px] border-b-2 px-3 xl:px-3.5 py-2 text-[14px] font-semibold transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]/40 ${
                        active || megaOpen ? "border-[#2D6E7A] text-[#2D6E7A] bg-[#EAF3F5]/70" : "border-transparent text-[#1A3840] hover:text-[#2D6E7A] hover:bg-[#EAF3F5]/50"
                      }`}
                    >
                      Services
                      <ChevronDown size={15} strokeWidth={2.2} className={`transition-transform duration-300 ${megaOpen ? "rotate-180 text-[#2D6E7A]" : "text-brand-muted group-hover:text-[#2D6E7A]"}`} />
                    </button>

                    <div
                      id="desktop-services-panel"
                      className={`fixed left-1/2 z-50 w-[min(1140px,calc(100vw-40px))] -translate-x-1/2 pt-2 transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] ${scrolled ? "top-[64px]" : "top-[74px]"} ${megaOpen ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-2 pointer-events-none"}`}
                      aria-hidden={!megaOpen}
                      aria-labelledby="desktop-services-trigger"
                      inert={!megaOpen}
                    >
                      <div className="rounded-[14px] border border-[#E8E4DE] bg-[#FEFCF9] shadow-[0_24px_60px_rgba(26,56,64,0.12)] overflow-hidden">
                        <div className="flex items-center justify-between border-b border-[#E8E4DE] bg-[#F7F5F1] px-6 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-white text-[#2D6E7A] shadow-xs border border-[#E8E4DE]">
                              <Grid3X3 size={15} strokeWidth={2.2} />
                            </span>
                            <span className="text-[13px] font-bold text-[#1A3840]">Engineering, AI &amp; Digital Growth Services</span>
                            <span className="rounded-full bg-[#EAF3F5] border border-[#2D6E7A]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#2D6E7A]">
                              {TOTAL_SERVICES} specialized services
                            </span>
                          </div>
                          <Link href="/services" onClick={closeMenus} className="group/all flex items-center gap-1.5 text-[12px] font-bold text-[#2D6E7A] hover:text-accent transition-colors">
                            View All Services <ArrowRight size={13} strokeWidth={2.2} className="transition-transform group-hover/all:translate-x-1" />
                          </Link>
                        </div>

                        <div className="grid grid-cols-5 divide-x divide-[#E8E4DE]/70 p-5 bg-[#FEFCF9]">
                          {SERVICE_CATEGORIES.map((cat) => (
                            <div key={cat.label} className="px-3 first:pl-1 last:pr-1 flex flex-col justify-between">
                              <div>
                                <Link href={cat.hubHref || "/services"} onClick={closeMenus} className="group/cat flex items-center justify-between pb-2 mb-2.5 border-b border-[#E8E4DE]/80">
                                  <span className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#1A3840] group-hover/cat:text-[#2D6E7A] transition-colors">
                                    {cat.label}
                                  </span>
                                  <ArrowRight size={11} className="opacity-0 -translate-x-1 group-hover/cat:opacity-100 group-hover/cat:translate-x-0 transition-all text-[#2D6E7A]" />
                                </Link>
                                <ul className="space-y-1">
                                  {cat.services.map((svc) => {
                                    const ServiceIcon = svc.Icon;
                                    const svcActive = pathname === svc.path;
                                    return (
                                      <li key={svc.name}>
                                        <Link href={svc.path} onClick={closeMenus} className={`group/item flex items-center gap-2 rounded-[6px] px-2 py-1.5 transition-all duration-150 ${svcActive ? "bg-[#EAF3F5]" : "hover:bg-[#EAF3F5]"}`}>
                                          <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-[5px] transition-colors ${svcActive ? "bg-[#2D6E7A] text-white" : "bg-[#EAF3F5] text-[#2D6E7A] group-hover/item:bg-[#2D6E7A] group-hover/item:text-white"}`}>
                                            <ServiceIcon size={13} strokeWidth={2.1} />
                                          </span>
                                          <span className="min-w-0 flex-1">
                                            <span className={`block text-[12px] font-semibold leading-tight transition-colors truncate ${svcActive ? "text-[#2D6E7A]" : "text-[#1A3840] group-hover/item:text-[#2D6E7A]"}`}>
                                              {svc.name}
                                            </span>
                                          </span>
                                        </Link>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                              <div className="pt-2.5 mt-3 border-t border-[#E8E4DE]/60">
                                <Link href={cat.hubHref || "/services"} onClick={closeMenus} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D6E7A] hover:text-accent transition-colors">
                                  Explore {cat.label} →
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between border-t border-[#E8E4DE] bg-[#F7F5F1] px-6 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span className="h-2 w-2 rounded-full bg-[#2D6E7A]" />
                            <p className="text-[11.5px] text-brand-muted">Software engineering, technical SEO, and practical delivery.</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <Link href="/pricing" onClick={closeMenus} className="text-[12px] font-semibold text-brand-muted hover:text-[#2D6E7A] transition-colors">Pricing Plans</Link>
                            <Link href="/contact" onClick={closeMenus} className="inline-flex items-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover px-3.5 py-1.5 text-[12px] font-bold text-white shadow-xs transition-all">
                              Start a Project <ArrowRight size={12} strokeWidth={2.2} />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );

              if (item.dropdown)
                return (
                  <li key={item.name} className="relative" onMouseEnter={() => onDropEnter(idx)} onMouseLeave={onDropLeave} onBlur={(event) => closeMenuAfterBlur(event, idx)}>
                    <button
                      id={`desktop-${item.name.toLowerCase()}-trigger`}
                      ref={setDesktopTriggerRef(`dropdown-${idx}`)}
                      type="button"
                      onClick={() => toggleDropdown(idx)}
                      aria-haspopup="true"
                      aria-expanded={openDropdown === idx}
                      aria-controls={`desktop-${item.name.toLowerCase()}-panel`}
                      aria-current={active ? "page" : undefined}
                      className={`group flex items-center gap-1.5 rounded-[6px] border-b-2 px-3 xl:px-3.5 py-2 text-[14px] font-semibold transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]/40 ${
                        active || openDropdown === idx ? "border-[#2D6E7A] text-[#2D6E7A] bg-[#EAF3F5]/70" : "border-transparent text-[#1A3840] hover:text-[#2D6E7A] hover:bg-[#EAF3F5]/50"
                      }`}
                    >
                      {item.name}
                      <ChevronDown size={15} strokeWidth={2.2} className={`transition-transform duration-300 ${openDropdown === idx ? "rotate-180 text-[#2D6E7A]" : "text-brand-muted group-hover:text-[#2D6E7A]"}`} />
                    </button>

                    <div
                      id={`desktop-${item.name.toLowerCase()}-panel`}
                      className={`absolute top-full left-0 pt-2 min-w-[250px] transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] ${openDropdown === idx ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-2 pointer-events-none"}`}
                      aria-hidden={openDropdown !== idx}
                      aria-labelledby={`desktop-${item.name.toLowerCase()}-trigger`}
                      inert={openDropdown !== idx}
                    >
                      <div className="rounded-[12px] border border-[#E8E4DE] bg-[#FEFCF9] p-2 shadow-[0_16px_46px_rgba(26,56,64,0.12)]">
                        {item.dropdown.map((sub) => {
                          const SubIcon = sub.Icon;
                          const subActive = sub.path === "/" ? pathname === "/" : pathname === sub.path || pathname.startsWith(`${sub.path}/`);
                          return (
                            <Link
                              key={sub.name}
                              href={sub.path}
                              onClick={closeMenus}
                              className={`group/sub flex items-start gap-2.5 rounded-[8px] px-3 py-2.5 transition-colors duration-150 ${subActive ? "bg-[#EAF3F5] text-[#2D6E7A]" : "text-[#1A3840] hover:bg-[#EAF3F5] hover:text-[#2D6E7A]"}`}
                            >
                              {SubIcon && (
                                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] transition-colors ${subActive ? "bg-[#2D6E7A] text-white" : "bg-[#EAF3F5] text-[#2D6E7A] group-hover/sub:bg-[#2D6E7A] group-hover/sub:text-white"}`}>
                                  <SubIcon size={13} strokeWidth={2.1} />
                                </span>
                              )}
                              <span className="min-w-0">
                                <span className="block text-[13px] font-semibold leading-tight">{sub.name}</span>
                                {sub.desc && <span className="mt-0.5 block text-[11px] font-normal text-brand-muted">{sub.desc}</span>}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </li>
                );

              return (
                <li key={item.name}>
                  <Link
                    href={item.path}
                    onClick={closeMenus}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center rounded-[6px] border-b-2 px-3 xl:px-3.5 py-2 text-[14px] font-semibold transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]/40 ${
                      active ? "border-[#2D6E7A] text-[#2D6E7A] bg-[#EAF3F5]/70" : "border-transparent text-[#1A3840] hover:text-[#2D6E7A] hover:bg-[#EAF3F5]/50"
                    }`}
                  >
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openSearch("")}
            aria-label="Search Kraviona (Ctrl+K)"
            className="flex h-10 items-center gap-2 rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] px-3 text-[13px] font-medium text-brand-muted transition-colors hover:border-[#2D6E7A] hover:bg-[#EAF3F5] hover:text-[#1A3840] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]/40"
          >
            <Search size={15} strokeWidth={2.1} className="text-[#2D6E7A]" aria-hidden="true" />
            <span className="hidden xl:inline">Search...</span>
            <kbd className="hidden xl:inline-flex items-center rounded border border-[#E8E4DE] bg-[#FEFCF9] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-brand-muted">
              Ctrl K
            </kbd>
          </button>

          <Link href="/contact" className="flex items-center gap-2 rounded-xl bg-accent hover:bg-accent-hover px-4 xl:px-5 py-2.5 text-[13.5px] font-bold text-white shadow-sm transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]/40" aria-label="Start a project">
            Start Project
            <ArrowRight size={15} strokeWidth={2.2} />
          </Link>
        </div>
      </header>
      <header
        className={`xl:hidden fixed top-0 left-0 w-full z-50 flex items-center justify-between px-4 transition-all duration-300 ${
          scrolled ? "h-[62px] border-b border-[#E8E4DE] bg-[#FEFCF9]/98 backdrop-blur-xl shadow-xs" : "h-[68px] border-b border-[#E8E4DE]/80 bg-[#FEFCF9]/95 backdrop-blur-md"
        }`}
      >
        <Link href="/" onClick={closeMobile} aria-label="Kraviona – Homepage" className="flex items-center">
          <Image src="/full-logo.webp" alt="Kraviona – vision innovative development" width={135} height={44} priority sizes="135px" className="h-8 w-auto object-contain" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openSearch("")}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F5F1] text-[#1A3840] border border-[#E8E4DE] transition-colors hover:bg-[#EAF3F5] hover:text-[#2D6E7A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6E7A]/40"
            aria-label="Open search"
          >
            <Search size={18} strokeWidth={2.1} />
          </button>
          <button type="button" onClick={() => setMobileOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3F5] text-[#1A3840] border border-[#E8E4DE] transition-colors hover:bg-[#2D6E7A] hover:text-white focus-visible:outline-none" aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="mobile-nav">
            <Menu size={20} strokeWidth={2.2} />
          </button>
        </div>
      </header>

      <div onClick={closeMobile} aria-hidden="true" className={`fixed inset-0 bg-[#1A3840]/40 backdrop-blur-[2px] z-[60] xl:hidden transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`} />

      <div
        id="mobile-nav"
        ref={mobileDialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        className={`fixed top-0 right-0 h-full w-[88%] max-w-[370px] bg-[#FEFCF9] text-[#1A3840] z-[70] xl:hidden flex flex-col shadow-[-16px_0_48px_rgba(26,56,64,0.18)] border-l border-[#E8E4DE] transition-transform duration-350 ease-[cubic-bezier(0.4,0,0.2,1)] ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex h-[70px] items-center justify-between border-b border-[#E8E4DE] bg-[#F7F5F1] px-5">
          <Link href="/" onClick={closeMobile} className="flex items-center">
            <Image src="/full-logo.webp" alt="Kraviona – vision innovative development" width={130} height={42} sizes="130px" className="h-8 w-auto object-contain" />
          </Link>
          <button type="button" onClick={closeMobile} className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[#1A3840] bg-white border border-[#E8E4DE] transition-colors hover:bg-[#EAF3F5]" aria-label="Close navigation">
            <X size={19} strokeWidth={2.2} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3" aria-label="Mobile navigation">
          <button
            type="button"
            onClick={() => {
              closeMobile();
              openSearch("");
            }}
            className="mb-3 flex w-full items-center gap-2.5 rounded-[6px] border border-[#E8E4DE] bg-[#F7F5F1] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-brand-muted transition-colors hover:border-[#2D6E7A] hover:bg-[#EAF3F5] hover:text-[#1A3840]"
          >
            <Search size={16} strokeWidth={2} className="text-[#2D6E7A]" aria-hidden="true" />
            <span className="flex-1">Search services, SEO, AI...</span>
          </button>

          <ul className="space-y-1">
            <MobileLink href="/" active={pathname === "/"} onClick={closeMobile}>Home</MobileLink>

            <MobileAccordion label="Services" open={mobileAcc === "services"} onToggle={() => { router.prefetch("/services"); setMobileAcc(mobileAcc === "services" ? null : "services"); }}>
              <Link href="/services" onClick={closeMobile} className="flex items-center justify-between border-b border-[#E8E4DE] px-4 py-3 text-[13px] font-bold text-[#2D6E7A] bg-[#EAF3F5]/50 transition-colors hover:bg-[#EAF3F5]">
                View All Services <ArrowRight size={15} strokeWidth={2.2} />
              </Link>
              {SERVICE_CATEGORIES.map((cat) => (
                <div key={cat.label} className="border-b border-[#E8E4DE] last:border-0">
                  <Link href={cat.hubHref || "/services"} onClick={closeMobile} className="block px-4 pt-3.5 pb-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-brand-muted hover:text-[#2D6E7A]">
                    {cat.label}
                  </Link>
                  {cat.services.map((svc) => {
                    const ServiceIcon = svc.Icon;
                    return (
                      <Link key={svc.name} href={svc.path} onClick={closeMobile} className="flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium text-[#1A3840] transition-colors hover:bg-[#EAF3F5] hover:text-[#2D6E7A]">
                        <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border border-[#E8E4DE] bg-white text-[#2D6E7A]">
                          <ServiceIcon size={14} strokeWidth={2.1} />
                        </span>
                        <span className="min-w-0">{svc.name}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </MobileAccordion>

            <MobileAccordion label="Solutions" open={mobileAcc === "solutions"} onToggle={() => { router.prefetch("/solutions"); setMobileAcc(mobileAcc === "solutions" ? null : "solutions"); }}>
              {SIMPLE_MENUS.Solutions.map((s) => (
                <Link key={s.name} href={s.path} onClick={closeMobile} className="block border-b border-[#E8E4DE] px-4 py-3 text-[13px] font-medium text-[#1A3840] transition-colors hover:bg-[#EAF3F5] hover:text-[#2D6E7A] last:border-0">
                  {s.name}
                </Link>
              ))}
            </MobileAccordion>

            <MobileLink href="/pricing" active={pathname.startsWith("/pricing")} onClick={closeMobile}>Pricing</MobileLink>

            <MobileAccordion label="Blog" open={mobileAcc === "blog"} onToggle={() => { router.prefetch("/blog"); setMobileAcc(mobileAcc === "blog" ? null : "blog"); }}>
              {SIMPLE_MENUS.Blog.map((s) => (
                <Link key={s.name} href={s.path} onClick={closeMobile} className="block border-b border-[#E8E4DE] px-4 py-3 text-[13px] font-medium text-[#1A3840] transition-colors hover:bg-[#EAF3F5] hover:text-[#2D6E7A] last:border-0">
                  {s.name}
                </Link>
              ))}
            </MobileAccordion>

            <MobileAccordion label="Company" open={mobileAcc === "company"} onToggle={() => { router.prefetch("/about"); setMobileAcc(mobileAcc === "company" ? null : "company"); }}>
              {SIMPLE_MENUS.Company.map((s) => (
                <Link key={s.name} href={s.path} onClick={closeMobile} className="block border-b border-[#E8E4DE] px-4 py-3 text-[13px] font-medium text-[#1A3840] transition-colors hover:bg-[#EAF3F5] hover:text-[#2D6E7A] last:border-0">
                  {s.name}
                </Link>
              ))}
            </MobileAccordion>

            <MobileLink href="/contact" active={pathname === "/contact"} onClick={closeMobile}>Contact</MobileLink>
          </ul>
        </nav>

        <div className="flex-shrink-0 space-y-2.5 border-t border-[#E8E4DE] bg-[#F7F5F1] p-4">
          <Link href="/contact" onClick={closeMobile} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent-hover py-3.5 text-[13.5px] font-bold text-white shadow-sm transition-all">
            Start Project <ArrowRight size={15} strokeWidth={2.2} />
          </Link>
          <a href="tel:+919608553167" onClick={closeMobile} className="flex w-full items-center justify-center gap-2 rounded-[6px] border border-[#2D6E7A] bg-white py-3 text-[13.5px] font-semibold text-[#2D6E7A] transition-colors hover:bg-[#EAF3F5]">
            <Phone size={16} strokeWidth={2.1} />
            +91 96085 53167
          </a>
        </div>
      </div>
    </>
  );
}

function MobileLink({ href, active, onClick, children }) {
  return (
    <li>
      <Link href={href} onClick={onClick} className={`block rounded-[6px] px-4 py-3 text-[14px] font-semibold transition-colors ${active ? "bg-[#EAF3F5] text-[#2D6E7A]" : "text-[#1A3840] hover:bg-[#EAF3F5] hover:text-[#2D6E7A]"}`}>
        {children}
      </Link>
    </li>
  );
}

function MobileAccordion({ label, open, onToggle, children }) {
  const panelId = `mobile-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-panel`;
  return (
    <li className="overflow-hidden rounded-[6px]">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between px-4 py-3 text-[14px] font-semibold text-[#1A3840] transition-colors hover:bg-[#EAF3F5] hover:text-[#2D6E7A]" aria-expanded={open} aria-controls={panelId}>
        {label}
        <ChevronDown size={16} strokeWidth={2.2} className={`transition-transform duration-200 text-brand-muted ${open ? "rotate-180 text-[#2D6E7A]" : ""}`} />
      </button>
      <div id={panelId} aria-hidden={!open} inert={!open} className={`grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden">
          <div className="mx-1 mb-2 overflow-hidden rounded-[8px] border border-[#E8E4DE] bg-[#F7F5F1]">{children}</div>
        </div>
      </div>
    </li>
  );
}
