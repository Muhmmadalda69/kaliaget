import mongoose, { Schema, model, models } from "mongoose";

const VenueClosureSchema = new Schema(
  {
    venue: { type: Schema.Types.ObjectId, ref: "Venue", default: null },
    date: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

VenueClosureSchema.index({ venue: 1, date: 1, startTime: 1, endTime: 1 });

export type VenueClosureDoc = mongoose.InferSchemaType<
  typeof VenueClosureSchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const VenueClosureModel =
  models.VenueClosure || model("VenueClosure", VenueClosureSchema);
