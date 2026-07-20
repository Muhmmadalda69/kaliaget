"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  ChevronDown,
  ExternalLink,
  LayoutGrid,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  Ticket,
} from "lucide-react";

export const CONTENT_SECTION_LABELS: Record<string, string> = {
  site: "Identitas Situs",
  nav: "Navigasi",
  hero: "Hero",
  about: "Tentang",
  features: "Pertanian",
  community: "Komunitas",
  space: "Organik Space",
  gallery: "Galeri",
  testimonials: "Testimoni",
  cta: "Ajakan (CTA)",
  contact: "Kontak",
  footer: "Footer",
};

type AdminArea = "content" | "messages" | "booking" | "events";

type NavigationProps = {
  current: AdminArea;
  sections?: string[];
  activeSection?: string;
  onSelectSection?: (section: string) => void;
};

function ContentItems({
  current,
  sections,
  activeSection,
  onSelectSection,
  mobile = false,
}: NavigationProps & { sections: string[]; mobile?: boolean }) {
  return (
    <>
      {sections.map((key) => {
        const active = current === "content" && activeSection === key;
        const className = mobile
          ? `rounded-xl px-3 py-2 text-left text-xs font-medium ${active ? "bg-[#075e54] text-white" : "text-[#54656f] hover:bg-[#e9edef]"
          }`
          : `block w-full rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors ${active
            ? "bg-[#075e54] text-white"
            : "text-[#54656f] hover:bg-[#e9edef] hover:text-[#075e54]"
          }`;

        if (current === "content" && onSelectSection) {
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectSection(key)}
              className={className}
            >
              {CONTENT_SECTION_LABELS[key] ?? key}
            </button>
          );
        }

        return (
          <a
            key={key}
            href={`/admin?section=${encodeURIComponent(key)}`}
            className={className}
          >
            {CONTENT_SECTION_LABELS[key] ?? key}
          </a>
        );
      })}
    </>
  );
}

export function AdminSidebar({
  current,
  sections = Object.keys(CONTENT_SECTION_LABELS),
  activeSection,
  onSelectSection,
}: NavigationProps) {
  const router = useRouter();
  const [contentOpen, setContentOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function toggleContent() {
    if (collapsed) {
      setCollapsed(false);
      setContentOpen(true);
      return;
    }
    setContentOpen((open) => !open);
  }

  return (
    <aside
      data-collapsed={collapsed ? "true" : "false"}
      className={`peer/sidebar fixed inset-y-0 left-0 z-40 hidden border-r border-[#d8e2dd] bg-[#f7f9f8] shadow-[8px_0_30px_-24px_rgba(7,94,84,0.5)] transition-[width] duration-300 lg:block ${collapsed ? "w-[88px]" : "w-[280px]"
        }`}
    >
      <div className="flex h-full min-h-0 flex-col">
        <div className={`flex h-[76px] shrink-0 items-center border-b border-[#d8e2dd] ${collapsed ? "justify-center px-2" : "gap-3 px-4"}`}>
          <a
            href="/admin"
            title="Kaliaget CMS"
            className="relative flex h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow-sm"
          >
            <img src="/img/logo.jpeg" alt="Kaliaget" className="h-full w-full object-cover" />
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#25d366]" />
          </a>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-base font-semibold text-[#075e54]">Kaliaget CMS</p>
              <p className="text-xs text-[#667781]">Kelola situs & layanan</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Perbesar sidebar" : "Kecilkan sidebar"}
            title={collapsed ? "Perbesar sidebar" : "Kecilkan sidebar"}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#54656f] hover:bg-[#e9edef] hover:text-[#075e54] ${collapsed ? "absolute -right-4 top-[84px] border border-[#d8e2dd] bg-white shadow-sm" : ""
              }`}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto p-2.5">
          <button
            type="button"
            onClick={toggleContent}
            aria-expanded={contentOpen && !collapsed}
            title={collapsed ? "Content" : undefined}
            className={`flex w-full items-center rounded-2xl py-2.5 text-sm font-semibold transition-colors ${collapsed ? "justify-center px-2" : "gap-3 px-3"
              } ${current === "content"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <LayoutGrid className="h-4 w-4" />
            </span>
            {!collapsed && (
              <>
                <span>Content</span>
                <ChevronDown
                  className={`ml-auto h-4 w-4 transition-transform duration-200 ${contentOpen ? "rotate-180" : ""}`}
                />
              </>
            )}
          </button>

          {!collapsed && (
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ${contentOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
            >
              <div className="overflow-hidden">
                <div className="mb-2 ml-[30px] mt-1 grid border-l border-[#c7d4cf] py-1 pl-3">
                  <ContentItems
                    current={current}
                    sections={sections}
                    activeSection={activeSection}
                    onSelectSection={onSelectSection}
                  />
                </div>
              </div>
            </div>
          )}

          <a
            href="/admin/messages"
            title={collapsed ? "Pesan" : undefined}
            className={`mt-1 flex items-center rounded-2xl py-2.5 text-sm font-semibold transition-colors ${collapsed ? "justify-center px-2" : "gap-3 px-3"
              } ${current === "messages"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <Mail className="h-4 w-4" />
            </span>
            {!collapsed && <span>Pesan</span>}
          </a>

          <a
            href="/admin/booking"
            title={collapsed ? "Pinjam Tempat" : undefined}
            className={`mt-1 flex items-center rounded-2xl py-2.5 text-sm font-semibold transition-colors ${collapsed ? "justify-center px-2" : "gap-3 px-3"
              } ${current === "booking"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <CalendarCheck className="h-4 w-4" />
            </span>
            {!collapsed && <span>Pinjam Tempat</span>}
          </a>

          <a
            href="/admin/events"
            title={collapsed ? "Event" : undefined}
            className={`mt-1 flex items-center rounded-2xl py-2.5 text-sm font-semibold transition-colors ${collapsed ? "justify-center px-2" : "gap-3 px-3"
              } ${current === "events"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <Ticket className="h-4 w-4" />
            </span>
            {!collapsed && <span>Event</span>}
          </a>
        </nav>

        <div className="shrink-0 border-t border-[#d8e2dd] p-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "Lihat Situs" : undefined}
            className={`flex items-center rounded-2xl py-2.5 text-sm font-semibold text-[#3b4a54] hover:bg-[#e9edef] ${collapsed ? "justify-center px-2" : "gap-3 px-3"
              }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <ExternalLink className="h-4 w-4" />
            </span>
            {!collapsed && <span>Lihat Situs</span>}
          </a>

          <button
            type="button"
            onClick={logout}
            title={collapsed ? "Logout" : undefined}
            className={`mt-1 flex w-full items-center rounded-2xl py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 ${collapsed ? "justify-center px-2" : "gap-3 px-3"
              }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <LogOut className="h-4 w-4" />
            </span>
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}

export function AdminMobileNavigation({
  current,
  sections = Object.keys(CONTENT_SECTION_LABELS),
  activeSection,
  onSelectSection,
}: NavigationProps) {
  const router = useRouter();
  const [contentOpen, setContentOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto max-w-lg overflow-hidden rounded-[26px] border border-[#d8e2dd] bg-[#f7f9f8]/95 shadow-[0_-12px_40px_-18px_rgba(7,94,84,0.45)] backdrop-blur-xl">
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ${contentOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
        >
          <div className="overflow-hidden">
            <div className="grid max-h-[46vh] grid-cols-2 gap-1 overflow-y-auto border-b border-[#d8e2dd] bg-white/80 p-3">
              <ContentItems
                current={current}
                sections={sections}
                activeSection={activeSection}
                onSelectSection={(section) => {
                  setContentOpen(false);
                  onSelectSection?.(section);
                }}
                mobile
              />
            </div>
          </div>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ${moreOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="overflow-hidden">
            <div className="grid grid-cols-2 gap-2 border-b border-[#d8e2dd] bg-white/80 p-3">
              <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-[#e9edef] px-3 py-3 text-xs font-semibold text-[#3b4a54]">
                <ExternalLink className="h-4 w-4" /> Lihat Situs
              </a>
              <button type="button" onClick={logout} className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-3 text-xs font-semibold text-red-600">
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1 p-2">
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setContentOpen((open) => !open);
            }}
            aria-expanded={contentOpen}
            className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition-colors ${current === "content"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <LayoutGrid className="h-5 w-5" />
            <span className="truncate">Content</span>
            <ChevronDown
              className={`absolute right-1.5 top-1.5 h-3 w-3 transition-transform ${contentOpen ? "rotate-180" : ""
                }`}
            />
          </button>
          <a
            href="/admin/messages"
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition-colors ${current === "messages"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <Mail className="h-5 w-5" />
            <span className="truncate">Pesan</span>
          </a>
          <a
            href="/admin/booking"
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition-colors ${current === "booking"
                ? "bg-[#d9fdd3] text-[#075e54]"
                : "text-[#3b4a54] hover:bg-[#e9edef]"
              }`}
          >
            <CalendarCheck className="h-5 w-5" />
            <span className="truncate">Pinjam</span>
          </a>
          <a
            href="/admin/events"
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition-colors ${current === "events" ? "bg-[#d9fdd3] text-[#075e54]" : "text-[#3b4a54] hover:bg-[#e9edef]"}`}
          >
            <Ticket className="h-5 w-5" />
            <span className="truncate">Event</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setContentOpen(false);
              setMoreOpen((open) => !open);
            }}
            aria-expanded={moreOpen}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition-colors ${moreOpen ? "bg-[#e9edef] text-[#075e54]" : "text-[#3b4a54] hover:bg-[#e9edef]"}`}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span className="truncate">Lainnya</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
