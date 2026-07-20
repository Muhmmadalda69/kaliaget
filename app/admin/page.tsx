"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { JsonEditor } from "@/components/admin/JsonEditor";
import {
  AdminMobileNavigation,
  AdminSidebar,
  CONTENT_SECTION_LABELS,
} from "@/components/admin/AdminNavigation";

type Content = Record<string, unknown>;

export default function AdminPage() {
  const router = useRouter();
  const [content, setContent] = useState<Content | null>(null);
  const [active, setActive] = useState<string>("site");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const requestedSection = new URLSearchParams(window.location.search).get("section");
    if (requestedSection && CONTENT_SECTION_LABELS[requestedSection]) {
      setActive(requestedSection);
    }
  }, []);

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
      <AdminSidebar
        current="content"
        sections={sections}
        activeSection={active}
        onSelectSection={(key) => {
          setActive(key);
          window.history.replaceState(null, "", `/admin?section=${encodeURIComponent(key)}`);
        }}
      />

      <div className="min-h-screen transition-[margin] duration-300 lg:ml-[280px] peer-data-[collapsed=true]/sidebar:lg:ml-[88px]">
        <AdminMobileNavigation
          current="content"
          sections={sections}
          activeSection={active}
          onSelectSection={(key) => {
            setActive(key);
            window.history.replaceState(null, "", `/admin?section=${encodeURIComponent(key)}`);
          }}
        />

        <main className="mx-auto max-w-[1500px] px-4 py-6 pb-32 lg:pb-6">

        {/* Editor. Extra bottom padding on mobile so the peeking bottom
            sheet never covers the last fields. */}
        <section className="overflow-x-hidden rounded-organic border border-primary/10 bg-white p-4 sm:p-7">
          <h2 className="mb-5 border-b border-primary/10 pb-4 font-heading text-xl font-semibold text-primary-dark">
            {CONTENT_SECTION_LABELS[active] ?? active}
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
        </main>
      </div>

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
