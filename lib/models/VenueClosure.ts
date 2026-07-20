import mongoose, { Schema } from "mongoose";

const VenueClosureSchema = new Schema(
  {
    venue: { type: Schema.Types.ObjectId, ref: "Venue", default: null },
    // `date` is retained for backward compatibility with existing single-day records.
    date: { type: String, trim: true },
    startDate: { type: String, trim: true },
    endDate: { type: String, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

VenueClosureSchema.index({ venue: 1, startDate: 1, endDate: 1, startTime: 1, endTime: 1 });
VenueClosureSchema.index({ venue: 1, date: 1 });

export type VenueClosureDoc = mongoose.InferSchemaType<
  typeof VenueClosureSchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const VenueClosureModel =
  mongoose.models.VenueClosure ||
  mongoose.model("VenueClosure", VenueClosureSchema);
