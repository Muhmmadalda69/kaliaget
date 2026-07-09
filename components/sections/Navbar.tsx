"use client";

import { useState, useEffect } from "react";
import { Menu, X, Leaf } from "lucide-react";
import type { SiteContent } from "@/lib/types";

export default function Navbar({ content }: { content: SiteContent }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { nav, site } = content;

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <nav
        className={`container-page flex items-center justify-between rounded-organic border transition-all duration-300 ${
          scrolled
            ? "glass border-primary/10 shadow-glass py-3"
            : "border-transparent bg-white/40 py-4"
        }`}
        aria-label="Navigasi utama"
      >
        <a href="#hero" className="flex items-center gap-2 pl-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-lg font-semibold text-primary-dark">
            {site.logoText}
          </span>
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {nav.links.map((link, i) => (
            <li key={i}>
              <a
                href={link.href}
                className="cursor-pointer rounded-full px-4 py-2 text-sm font-medium text-ink/80 transition-colors duration-200 hover:bg-primary/10 hover:text-primary-dark"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 pr-1">
          <a
            href={nav.cta.href}
            className="hidden cursor-pointer rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-natural transition-colors duration-200 hover:bg-accent-light sm:inline-block"
          >
            {nav.cta.label}
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-primary-dark hover:bg-primary/10 lg:hidden"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="container-page mt-2 animate-fade-up rounded-organic glass border border-primary/10 p-4 shadow-glass lg:hidden">
          <ul className="flex flex-col gap-1">
            {nav.links.map((link, i) => (
              <li key={i}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block cursor-pointer rounded-xl px-4 py-3 text-base font-medium text-ink/80 transition-colors hover:bg-primary/10 hover:text-primary-dark"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="mt-2">
              <a
                href={nav.cta.href}
                onClick={() => setOpen(false)}
                className="block cursor-pointer rounded-full bg-accent px-5 py-3 text-center font-semibold text-white"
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
