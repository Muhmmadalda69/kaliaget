import mongoose, { Schema } from "mongoose";

export const EVENT_LIFECYCLES = ["draft", "published", "closed", "archived"] as const;
export const EVENT_PRICING_MODES = ["free", "paid"] as const;

const EventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 180 },
    summary: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    banner: { type: String, required: true, trim: true, maxlength: 1000 },
    bannerAlt: { type: String, required: true, trim: true, maxlength: 300 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    address: { type: String, default: "", trim: true, maxlength: 500 },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date, required: true },
    registrationStart: { type: Date, required: true },
    registrationEnd: { type: Date, required: true, index: true },
    pricingMode: { type: String, enum: EVENT_PRICING_MODES, required: true },
    lifecycle: { type: String, enum: EVENT_LIFECYCLES, default: "draft", index: true },
    featured: { type: Boolean, default: false, index: true },
    popupEligible: { type: Boolean, default: false },
    highlights: { type: [String], default: [] },
    contact: { type: String, default: "", trim: true, maxlength: 200 },
    terms: { type: String, default: "", trim: true, maxlength: 5000 },
  },
  { timestamps: true }
);

EventSchema.index({ lifecycle: 1, startAt: 1 });

export const EventModel: mongoose.Model<any> =
  mongoose.models.Event || mongoose.model("Event", EventSchema);
