"use client";

import { useRef, useState } from "react";
import { Link2, Upload, Loader2, X, ImageIcon } from "lucide-react";

export function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [mode, setMode] = useState<"link" | "upload">("link");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah.");
      } else {
        onChange(json.url);
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink/50">
        {label}
      </span>

      <div className="rounded-xl border border-primary/20 bg-white p-3">
        {/* Preview */}
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-primary/10 bg-primary/[0.04]">
            {value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value}
                alt="Pratinjau"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon className="h-6 w-6 text-ink/30" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink/60">
              {value || "Belum ada gambar"}
            </p>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" /> Hapus
              </button>
            )}
          </div>
        </div>

        {/* Mode toggle */}
        <div className="mb-2 inline-flex rounded-lg bg-primary/[0.06] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("link")}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1.5 font-medium transition-colors ${
              mode === "link" ? "bg-white text-primary-dark shadow-sm" : "text-ink/60"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" /> Tautan
          </button>
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-1.5 font-medium transition-colors ${
              mode === "upload" ? "bg-white text-primary-dark shadow-sm" : "text-ink/60"
            }`}
          >
            <Upload className="h-3.5 w-3.5" /> Unggah
          </button>
        </div>

        {mode === "link" ? (
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://…"
            className="w-full rounded-lg border border-primary/20 bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-primary"
          />
        ) : (
          <div>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary/30 bg-primary/[0.03] px-4 py-3 text-sm font-medium text-primary-dark transition-colors hover:bg-primary/[0.07] disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Mengunggah…
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" /> Pilih gambar (maks 5 MB)
                </>
              )}
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
