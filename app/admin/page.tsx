"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  LogOut,
  ExternalLink,
  Leaf,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CalendarCheck,
} from "lucide-react";
import { JsonEditor } from "@/components/admin/JsonEditor";
import { SectionSheet } from "@/components/admin/SectionSheet";

type Content = Record<string, unknown>;

const SECTION_LABELS: Record<string, string> = {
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

export default function AdminPage() {
  const router = useRouter();
  const [content, setContent] = useState<Content | null>(null);
  const [active, setActive] = useState<string>("site");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => {
        if (r.status === 401) {
          router.push("/admin/login");
          throw new Error("unauthorized");
        }
        return r.json();
      })
      .then((data) => {
        setContent(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  async function save() {
    if (!content) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan.");
        setTimeout(() => setError(null), 4000);
      } else {
        setMessage("Perubahan tersimpan.");
        setTimeout(() => setMessage(null), 3000);
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setTimeout(() => setError(null), 4000);
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-ink/70">
        Gagal memuat konten.
      </div>
    );
  }

  const sections = Object.keys(content);

  return (
    <div className="min-h-screen bg-cream">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-primary/10 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg font-semibold text-primary-dark">
              Kaliaget CMS
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a
              href="/admin/booking"
              aria-label="Kelola Pinjam Tempat"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-primary/20 p-2 sm:px-4 sm:py-2 text-sm font-medium text-primary-dark hover:bg-primary/5"
            >
              <CalendarCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Pinjam Tempat</span>
            </a>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Lihat Situs"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-primary/20 p-2 sm:px-4 sm:py-2 text-sm font-medium text-primary-dark hover:bg-primary/5"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Lihat Situs</span>
            </a>
            <button
              onClick={logout}
              aria-label="Keluar"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-ink/60 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_1fr]">
        {/* Desktop sidebar */}
        <nav className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          <ul className="flex flex-col gap-2">
            {sections.map((key) => (
              <li key={key}>
                <button
                  onClick={() => setActive(key)}
                  className={`w-full cursor-pointer rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors ${active === key
                      ? "bg-primary text-white"
                      : "text-ink/70 hover:bg-primary/10"
                    }`}
                >
                  {SECTION_LABELS[key] ?? key}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Editor. Extra bottom padding on mobile so the peeking bottom
            sheet never covers the last fields. */}
        <section className="overflow-x-hidden rounded-organic border border-primary/10 bg-white p-4 pb-28 sm:p-7 lg:pb-7">
          <h2 className="mb-5 border-b border-primary/10 pb-4 font-heading text-xl font-semibold text-primary-dark">
            {SECTION_LABELS[active] ?? active}
          </h2>
          <JsonEditor
            value={content[active]}
            onChange={(v) => setContent({ ...content, [active]: v })}
          />
          <div className="mt-8 border-t border-primary/10 pt-5 flex justify-end">
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-light disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Simpan Perubahan
            </button>
          </div>
        </section>
      </div>

      {/* Persistent draggable bottom sheet — mobile section navigation */}
      <SectionSheet
        sections={sections}
        active={active}
        labels={SECTION_LABELS}
        onSelect={(key) => setActive(key)}
      />

      {/* Toast — save feedback (visible on all screen sizes) */}
      {(message || error) && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-natural"
          style={{ backgroundColor: error ? "#DC2626" : "#15803D" }}
        >
          {error ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {error || message}
        </div>
      )}
    </div>
  );
}
