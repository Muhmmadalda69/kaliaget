"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { LucideIcon } from "lucide-react";
import {
  LayoutGrid,
  Globe,
  Menu,
  Sparkles,
  Info,
  Sprout,
  Users,
  TreePine,
  Images,
  Quote,
  Megaphone,
  Mail,
  PanelBottom,
} from "lucide-react";

const PEEK = 100; // px visible when collapsed (drag header)
const FULL_RATIO = 0.85; // sheet's full height as a fraction of viewport

/** Map each section key to a lucide icon. */
const SECTION_ICONS: Record<string, LucideIcon> = {
  site: Globe,
  nav: Menu,
  hero: Sparkles,
  about: Info,
  features: Sprout,
  community: Users,
  space: TreePine,
  gallery: Images,
  testimonials: Quote,
  cta: Megaphone,
  contact: Mail,
  footer: PanelBottom,
};

/**
 * Persistent, non-modal bottom sheet for section navigation on mobile.
 * Always visible (peeking) and draggable between peek / half / full snap
 * points. It has NO backdrop, so the page content behind it stays fully
 * interactive at any snap position.
 */
export function SectionSheet({
  sections,
  active,
  labels,
  onSelect,
}: {
  sections: string[];
  active: string;
  labels: Record<string, string>;
  onSelect: (key: string) => void;
}) {
  const [vh, setVh] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerHeight : 800
  );
  const fullH = vh * FULL_RATIO;
  const peekT = Math.max(fullH - PEEK, 0); // most collapsed
  const halfT = Math.max(fullH - vh * 0.5, 0); // half open
  const fullT = 0; // fully open

  // translate = how far the sheet is pushed DOWN from fully-open (px)
  const [translate, setTranslate] = useState<number>(peekT);
  const [dragging, setDragging] = useState(false);
  const [reduced, setReduced] = useState(false);
  const drag = useRef<{ startY: number; startT: number } | null>(null);

  useEffect(() => {
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener("resize", onResize);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("resize", onResize);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // Keep translate within range when the viewport changes.
  useEffect(() => {
    setTranslate((t) => Math.min(Math.max(t, fullT), peekT));
  }, [peekT]);

  const snapNearest = useCallback(
    (t: number) => {
      const cands = [fullT, halfT, peekT];
      return cands.reduce((a, b) =>
        Math.abs(b - t) < Math.abs(a - t) ? b : a
      );
    },
    [halfT, peekT]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { startY: e.clientY, startT: translate };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.startY;
    const next = Math.min(Math.max(drag.current.startT + dy, fullT), peekT);
    setTranslate(next);
  };
  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    setTranslate((t) => snapNearest(t));
  };

  // Keyboard support on the handle.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setTranslate((t) => (t > halfT ? halfT : fullT));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setTranslate((t) => (t < halfT ? halfT : peekT));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setTranslate((t) => (t >= peekT - 4 ? halfT : peekT));
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 lg:hidden">
      <div
        style={{
          height: fullH,
          transform: `translateY(${translate}px)`,
          transition: dragging || reduced
            ? "none"
            : "transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)",
        }}
        className="pointer-events-auto flex flex-col rounded-t-3xl border-t border-primary/15 bg-cream shadow-[0_-10px_40px_-8px_rgba(20,83,45,0.28)]"
      >
        {/* Drag handle / header */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Geser untuk membuka atau menutup daftar bagian"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
          className="shrink-0 cursor-grab touch-none select-none px-5 pb-3 pt-3 active:cursor-grabbing"
        >
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-primary/25" />
          <div className="flex items-center gap-2 text-sm font-medium text-primary-dark">
            <LayoutGrid className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-ink/50">Bagian:</span>
            <span className="truncate">{labels[active] ?? active}</span>
          </div>
        </div>

        {/* Section list — scrolls when expanded */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
          <ul className="grid grid-cols-4 gap-2">
            {sections.map((key) => {
              const isActive = active === key;
              const Icon = SECTION_ICONS[key] ?? LayoutGrid;
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(key);
                      // Collapse to peek so the content is visible again.
                      setTranslate(peekT);
                    }}
                    className={`flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center transition-colors ${isActive
                        ? "bg-primary text-white shadow-natural"
                        : "bg-white text-ink/70 hover:bg-primary/10"
                      }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="text-[10px] font-medium leading-tight">
                      {labels[key] ?? key}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
