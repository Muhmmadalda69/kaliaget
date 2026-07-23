"use client";

import { Plus, Trash2, ChevronDown } from "lucide-react";
import { useState } from "react";
import { ImageField } from "./ImageField";
import { IconField } from "./IconField";

type Json = unknown;

// Leaf keys whose string value is an image URL — rendered with link/upload UI.
const IMAGE_KEYS = new Set([
  "image",
  "src",
  "logo",
  "avatar",
  "photo",
  "cover",
  "background",
  "thumbnail",
]);

// Leaf keys whose string value is a Lucide icon name — rendered with a picker.
const ICON_KEYS = new Set(["icon"]);

function humanize(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[-_]/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
}

// Build a blank clone of a template value so "Add item" produces the right shape.
function blankLike(template: Json): Json {
  if (Array.isArray(template)) return [];
  if (template && typeof template === "object") {
    const out: Record<string, Json> = {};
    for (const [k, v] of Object.entries(template as Record<string, Json>)) {
      out[k] = blankLike(v);
    }
    return out;
  }
  if (typeof template === "number") return 0;
  if (typeof template === "boolean") return false;
  return "";
}

function StringField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const multiline = value.length > 40 || value.includes("\n");
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink/50">
        {label}
      </span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full resize-y rounded-lg border border-primary/20 bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-primary"
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-primary/20 bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-primary"
        />
      )}
    </label>
  );
}

export function JsonEditor({
  value,
  onChange,
  label,
  fieldKey,
  depth = 0,
}: {
  value: Json;
  onChange: (v: Json) => void;
  label?: string;
  fieldKey?: string;
  depth?: number;
}) {
  const [open, setOpen] = useState(depth < 1);

  // Primitives
  if (typeof value === "string") {
    if (fieldKey && IMAGE_KEYS.has(fieldKey)) {
      return (
        <ImageField
          label={label ?? ""}
          value={value}
          onChange={(v) => onChange(v)}
        />
      );
    }
    if (fieldKey && ICON_KEYS.has(fieldKey)) {
      return (
        <IconField
          label={label ?? ""}
          value={value}
          onChange={(v) => onChange(v)}
        />
      );
    }
    return (
      <StringField
        label={label ?? ""}
        value={value}
        onChange={(v) => onChange(v)}
      />
    );
  }
  if (typeof value === "number") {
    return (
      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink/50">
          {label}
        </span>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full rounded-lg border border-primary/20 bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-primary"
        />
      </label>
    );
  }
  if (typeof value === "boolean") {
    return (
      <label className="flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 cursor-pointer accent-primary"
        />
        <span className="text-sm font-medium text-ink">{label}</span>
      </label>
    );
  }

  // Arrays
  if (Array.isArray(value)) {
    const template = value[0];
    const collapsible = depth > 0;
    return (
      <div className="rounded-xl border border-primary/15 bg-primary/[0.03] p-2.5 sm:p-3.5">
        <div className="flex items-center justify-between">
          {collapsible ? (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex flex-1 cursor-pointer items-center gap-1.5 text-left"
            >
              <ChevronDown
                className={`h-4 w-4 text-ink/40 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              />
              <span className="text-sm font-semibold text-primary-dark">
                {label} <span className="text-ink/40">({value.length})</span>
              </span>
            </button>
          ) : (
            <span className="text-sm font-semibold text-primary-dark">
              {label} <span className="text-ink/40">({value.length})</span>
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              onChange([...value, template ? blankLike(template) : ""])
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-medium text-white hover:bg-primary-dark"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah
          </button>
        </div>
        {(!collapsible || open) && (
          <div className="mt-2.5 space-y-3">
            {value.map((item, i) => (
              <div
                key={i}
                className="relative rounded-lg border border-primary/10 bg-white p-2.5 pr-8 sm:p-3 sm:pr-10"
              >
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, idx) => idx !== i))}
                  aria-label="Hapus item"
                  className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <JsonEditor
                  value={item}
                  label={`#${i + 1}`}
                  depth={depth + 1}
                  onChange={(v) => {
                    const next = [...value];
                    next[i] = v;
                    onChange(next);
                  }}
                />
              </div>
            ))}
            {value.length === 0 && (
              <p className="text-xs text-ink/40">Belum ada item.</p>
            )}
          </div>
        )}
      </div>
    );
  }

  // Objects
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, Json>);
    const collapsible = depth > 0;
    return (
      <div
        className={
          depth === 0
            ? "space-y-4"
            : "rounded-xl border border-primary/15 bg-white p-2.5 sm:p-3.5"
        }
      >
        {collapsible && label && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between text-left"
          >
            <span className="text-sm font-semibold text-primary-dark">
              {label}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-ink/40 transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
        {(!collapsible || open) && (
          <div className={depth === 0 ? "space-y-4" : "mt-2.5 space-y-3"}>
            {entries.map(([k, v]) => (
              <JsonEditor
                key={k}
                value={v}
                label={humanize(k)}
                fieldKey={k}
                depth={depth + 1}
                onChange={(nv) => onChange({ ...value, [k]: nv })}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
