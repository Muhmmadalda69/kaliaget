import mongoose, { Schema } from "mongoose";

const VenueSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 1200 },
    location: { type: String, default: "", trim: true, maxlength: 200 },
    capacity: { type: Number, default: null, min: 0 },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export type VenueDoc = mongoose.InferSchemaType<typeof VenueSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const VenueModel =
  mongoose.models.Venue || mongoose.model("Venue", VenueSchema);
