import mongoose, { Schema } from "mongoose";

/**
 * A single document holds the entire editable content tree for the site.
 * `key` is a stable singleton identifier ("main"). `data` is a Mixed field so
 * the CMS can add or reshape sections without a migration — maximum flexibility.
 */
const SiteContentSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false }
);

export type SiteContentDoc = mongoose.InferSchemaType<typeof SiteContentSchema>;

export const SiteContentModel =
  mongoose.models.SiteContent || mongoose.model("SiteContent", SiteContentSchema);
