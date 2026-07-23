"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Icon, AVAILABLE_ICONS } from "../Icon";

/**
 * Visual icon picker for CMS "icon" fields. Instead of typing the icon name,
 * the admin clicks a thumbnail from the grid of available Lucide icons.
 */
export function IconField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return AVAILABLE_ICONS;
    return AVAILABLE_ICONS.filter((name) => name.includes(q));
  }, [query]);

  // Close the popover when clicking outside or pressing Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Reset the search box each time the popover opens.
  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  return (
    <div className="block" ref={wrapRef}>
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink/50">
        {label}
      </span>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-primary/20 bg-white px-3 py-2 text-left text-base sm:text-sm outline-none focus:border-primary"
        >
          <span className="flex items-center gap-2 text-ink">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon name={value} className="h-4 w-4" />
            </span>
            <span className="truncate">{value || "Pilih ikon"}</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink/40 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <div className="absolute z-20 mt-1 w-full rounded-xl border border-primary/20 bg-white p-2 shadow-natural">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari ikon…"
                className="w-full rounded-lg border border-primary/20 bg-white py-1.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="flex max-h-56 flex-wrap gap-1 overflow-y-auto">
              {results.map((name) => {
                const active = name === value;
                return (
                  <button
                    key={name}
                    type="button"
                    title={name}
                    onClick={() => {
                      onChange(name);
                      setOpen(false);
                    }}
                    className={`relative flex cursor-pointer items-center justify-center rounded-lg border p-2 transition-colors ${
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-transparent text-ink/60 hover:bg-primary/5"
                    }`}
                  >
                    <Icon name={name} className="h-5 w-5" />
                    {active && (
                      <Check className="absolute -right-0.5 -top-0.5 h-3 w-3 text-primary" />
                    )}
                  </button>
                );
              })}
              {results.length === 0 && (
                <p className="w-full px-1 py-2 text-center text-xs text-ink/40">
                  Ikon tidak ditemukan.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
