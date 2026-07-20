"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  ChevronDown,
  Leaf,
  Menu,
  X,
  Home,
  Info,
  Sprout,
  Users,
  Music,
  Images,
  Mail,
  CalendarHeart,
  type LucideIcon,
} from "lucide-react";
import type { Link, SiteContent } from "@/lib/types";

const BOOKING_LINK = { label: "Pinjam Tempat", href: "/booking" };
const EVENT_LINK = { label: "Event", href: "/events" };
const PRIMARY_HREFS = new Set(["#about", "#features", "#space", "/events", "/booking"]);

// Every nav destination maps to an icon (keyed by href, fallback by label).
const ICONS: Record<string, LucideIcon> = {
  "#hero": Home,
  "#about": Info,
  "#features": Sprout,
  "#community": Users,
  "#space": Music,
  "#gallery": Images,
  "#contact": Mail,
  "/booking": CalendarCheck,
  "/events": CalendarHeart,
};
function iconFor(href: string, label: string): LucideIcon {
  if (ICONS[href]) return ICONS[href];
  const l = label.toLowerCase();
  if (l.includes("tani") || l.includes("pertanian") || l.includes("kebun")) return Sprout;
  if (l.includes("komunitas") || l.includes("anggota")) return Users;
  if (l.includes("musik") || l.includes("space") || l.includes("seni")) return Music;
  if (l.includes("galeri") || l.includes("foto")) return Images;
  if (l.includes("kontak")) return Mail;
  if (l.includes("pinjam") || l.includes("booking")) return CalendarCheck;
  if (l.includes("event") || l.includes("acara")) return CalendarHeart;
  if (l.includes("tentang")) return Info;
  if (l.includes("beranda") || l.includes("home")) return Home;
  return Leaf;
}

export default function Navbar({ content }: { content: SiteContent }) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState<string>("#hero");
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll-spy: highlight the nav item for whichever section is in view.
  useEffect(() => {
    if (pathname !== "/") return;
    const ids = content.nav.links
      .map((l) => (l.href === "#booking" ? "/booking" : l.href))
      .filter((h) => h.startsWith("#"))
      .map((h) => h.slice(1));
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveHash("#" + entry.target.id);
        }
      },
      // A thin activation band around ~40% of the viewport height.
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname, content]);

  const { nav, site } = content;

  const normalizeRawLink = (link: Link): Link =>
    link.href === "#booking" ? { ...link, href: "/booking" } : link;

  const rawLinks = nav.links.map(normalizeRawLink);
  const bookingLinks = rawLinks.some((link) => link.href === BOOKING_LINK.href)
    ? rawLinks
    : [
      ...rawLinks.filter((link) => link.href !== "#contact"),
      BOOKING_LINK,
      ...rawLinks.filter((link) => link.href === "#contact"),
    ];
  const links = bookingLinks.some((link) => link.href === EVENT_LINK.href)
    ? bookingLinks
    : [
      ...bookingLinks.filter((link) => link.href !== "/booking"),
      EVENT_LINK,
      ...bookingLinks.filter((link) => link.href === "/booking"),
    ];

  const uniqueLinks = links.filter(
    (link, index, arr) =>
      arr.findIndex((item) => item.href === link.href) === index
  );
  const primaryLinks = uniqueLinks.filter((link) => PRIMARY_HREFS.has(link.href));
  const secondaryLinks = uniqueLinks.filter(
    (link) => link.href !== "#hero" && !PRIMARY_HREFS.has(link.href)
  );
  const hrefFor = (href: string) => {
    const normalized = href === "#booking" ? "/booking" : href;
    if (!normalized.startsWith("#")) return normalized;
    return pathname === "/" ? normalized : `/${normalized}`;
  };
  const isActive = (href: string) => {
    if (href.startsWith("#")) return pathname === "/" && activeHash === href;
    return pathname === href || pathname.startsWith(href + "/");
  };
  const homeHref = pathname === "/" ? "#hero" : "/";
  const ctaHref = hrefFor(nav.cta.href);
  const secondaryActive = secondaryLinks.some((l) => isActive(l.href));

  return (
    <header className="fixed inset-x-0 top-0 z-50 animate-fade-up px-4 pt-4">
      <nav
        className={`container-page flex items-center justify-between rounded-full border px-3 transition-all duration-300 ${scrolled
          ? "glass border-primary/10 py-2.5 shadow-glass"
          : "border-primary/10 bg-white/70 py-3"
          }`}
        aria-label="Navigasi utama"
      >
        <a href={homeHref} className="group flex min-w-0 items-center gap-2 pl-1">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-natural transition-transform duration-300 group-hover:rotate-[18deg] group-hover:scale-105">
            <img src="/img/logo.jpeg" alt="Kaliaget" className="h-full w-full rounded-full object-cover" />
          </span>
          <span className="truncate font-heading text-lg font-semibold text-primary-dark">
            {site.logoText}
          </span>
        </a>

        <ul className="hidden items-center gap-0.5 xl:flex">
          {primaryLinks.map((link, i) => {
            const active = isActive(link.href);
            const ItemIcon = iconFor(link.href, link.label);
            return (
              <li key={i}>
                <a
                  href={hrefFor(link.href)}
                  aria-current={active ? "page" : undefined}
                  onClick={() =>
                    link.href.startsWith("#") && setActiveHash(link.href)
                  }
                  className={`group relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-all duration-200 ${active
                    ? "bg-primary text-white shadow-natural"
                    : "text-ink/75 hover:-translate-y-0.5 hover:bg-primary/10 hover:text-primary-dark"
                    }`}
                >
                  <ItemIcon
                    className={`h-4 w-4 transition-transform duration-200 ${active
                      ? "scale-110"
                      : "group-hover:-translate-y-0.5 group-hover:scale-110"
                      }`}
                    aria-hidden="true"
                  />
                  {link.label}
                </a>
              </li>
            );
          })}
          {secondaryLinks.length > 0 && (
            <li className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-2 text-sm font-semibold transition-all duration-200 ${secondaryActive
                  ? "bg-primary text-white shadow-natural"
                  : "text-ink/75 hover:-translate-y-0.5 hover:bg-primary/10 hover:text-primary-dark"
                  }`}
                aria-expanded={moreOpen}
              >
                Lainnya
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${moreOpen ? "rotate-180" : ""
                    }`}
                  aria-hidden="true"
                />
              </button>
              {moreOpen && (
                <div className="absolute right-0 mt-2 w-56 origin-top-right animate-fade-up overflow-hidden rounded-2xl border border-primary/10 bg-white p-2 shadow-glass">
                  {secondaryLinks.map((link) => {
                    const ItemIcon = iconFor(link.href, link.label);
                    const active = isActive(link.href);
                    return (
                      <a
                        key={link.href}
                        href={hrefFor(link.href)}
                        onClick={() => {
                          setMoreOpen(false);
                          if (link.href.startsWith("#")) setActiveHash(link.href);
                        }}
                        className={`group flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${active
                          ? "bg-primary/10 text-primary-dark"
                          : "text-ink/75 hover:bg-primary/10 hover:text-primary-dark"
                          }`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-110">
                          <ItemIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        {link.label}
                      </a>
                    );
                  })}
                </div>
              )}
            </li>
          )}
        </ul>

        <div className="flex items-center gap-2 pr-1">
          <a
            href={ctaHref}
            className="hidden cursor-pointer rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-natural transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-light hover:shadow-lg sm:inline-flex"
          >
            {nav.cta.label}
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-primary-dark transition-colors hover:bg-primary/10 xl:hidden"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="container-page mt-2 animate-fade-up rounded-3xl border border-primary/10 glass p-3 shadow-glass xl:hidden">
          <ul className="grid gap-1 sm:grid-cols-2">
            {uniqueLinks
              .filter((link) => link.href !== "#hero")
              .map((link, i) => {
                const ItemIcon = iconFor(link.href, link.label);
                const active = isActive(link.href);
                return (
                  <li key={i}>
                    <a
                      href={hrefFor(link.href)}
                      onClick={() => {
                        setOpen(false);
                        if (link.href.startsWith("#")) setActiveHash(link.href);
                      }}
                      className={`group flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${active
                        ? "bg-primary text-white"
                        : "text-ink/80 hover:bg-primary/10 hover:text-primary-dark"
                        }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${active ? "bg-white/20" : "bg-primary/10 text-primary"
                          }`}
                      >
                        <ItemIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {link.label}
                    </a>
                  </li>
                );
              })}
            <li className="sm:col-span-2">
              <a
                href={ctaHref}
                onClick={() => setOpen(false)}
                className="mt-1 block cursor-pointer rounded-full bg-accent px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-accent-light"
              >
                {nav.cta.label}
              </a>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
