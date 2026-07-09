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
} from "lucide-react";
import { JsonEditor } from "@/components/admin/JsonEditor";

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
      } else {
        setMessage("Perubahan tersimpan.");
        setTimeout(() => setMessage(null), 3000);
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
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
          <div className="flex items-center gap-2">
            {message && (
              <span className="mr-1 hidden items-center gap-1 text-sm font-medium text-primary sm:flex">
                <CheckCircle2 className="h-4 w-4" /> {message}
              </span>
            )}
            {error && (
              <span className="mr-1 hidden text-sm font-medium text-red-600 sm:block">
                {error}
              </span>
            )}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary/20 px-4 py-2 text-sm font-medium text-primary-dark hover:bg-primary/5"
            >
              <ExternalLink className="h-4 w-4" /> Lihat Situs
            </a>
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-light disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Simpan
            </button>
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
        {/* Sidebar */}
        <nav className="lg:sticky lg:top-20 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {sections.map((key) => (
              <li key={key} className="shrink-0">
                <button
                  onClick={() => setActive(key)}
                  className={`w-full cursor-pointer whitespace-nowrap rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                    active === key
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

        {/* Editor */}
        <section className="rounded-organic border border-primary/10 bg-white p-5 sm:p-7">
          <h2 className="mb-5 font-heading text-xl font-semibold text-primary-dark">
            {SECTION_LABELS[active] ?? active}
          </h2>
          <JsonEditor
            value={content[active]}
            onChange={(v) => setContent({ ...content, [active]: v })}
          />
        </section>
      </div>
    </div>
  );
}
