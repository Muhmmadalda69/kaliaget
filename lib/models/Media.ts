import mongoose, { Schema } from "mongoose";

/**
 * Stores uploaded images as binary data in MongoDB so uploads work on
 * read-only / ephemeral hosts (e.g. Vercel) without an external object store.
 * Files are capped at 5MB by the upload route, well under Mongo's 16MB
 * document limit.
 */
const MediaSchema = new Schema(
  {
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export type MediaDoc = mongoose.InferSchemaType<typeof MediaSchema>;

export const MediaModel =
  mongoose.models.Media || mongoose.model("Media", MediaSchema);
