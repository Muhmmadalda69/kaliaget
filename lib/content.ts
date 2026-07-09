import { connectDB } from "./mongodb";
import { SiteContentModel } from "./models/SiteContent";
import defaultContent from "./default-content.json";
import type { SiteContent } from "./types";

export const DEFAULT_CONTENT = defaultContent as unknown as SiteContent;

type Obj = Record<string, unknown>;
const isPlainObject = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Deep-merge stored content over defaults. Stored values win for keys they
 * define; missing keys (e.g. a newly-added `hero.image`) fall back to the
 * default. Arrays are taken wholesale from the stored value when present.
 */
function deepMerge<T>(defaults: T, stored: unknown): T {
  if (!isPlainObject(defaults) || !isPlainObject(stored)) {
    return (stored === undefined ? defaults : (stored as T));
  }
  const out: Obj = { ...defaults };
  for (const key of Object.keys(stored)) {
    out[key] = deepMerge((defaults as Obj)[key], stored[key]);
  }
  return out as T;
}

/**
 * Read the site content tree. Falls back to the bundled default content if the
 * database is empty or unreachable, so the public site never hard-fails.
 */
export async function getContent(): Promise<SiteContent> {
  try {
    await connectDB();
    const doc = await SiteContentModel.findOne({ key: "main" })
      .lean<{ data?: SiteContent } | null>()
      .exec();
    if (doc?.data) {
      // Deep-merge over defaults so newly-added default fields still render
      // even if the stored document predates them.
      return deepMerge(DEFAULT_CONTENT, doc.data);
    }
  } catch (err) {
    console.error("[content] falling back to defaults:", err);
  }
  return DEFAULT_CONTENT;
}

export async function saveContent(data: SiteContent): Promise<SiteContent> {
  await connectDB();
  const doc = await SiteContentModel.findOneAndUpdate(
    { key: "main" },
    { key: "main", data },
    { upsert: true, new: true }
  )
    .lean<{ data?: SiteContent } | null>()
    .exec();
  return doc?.data ?? data;
}
