import mongoose, { Schema } from "mongoose";

export const BOOKING_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
] as const;

const BookingSchema = new Schema(
  {
    venue: { type: Schema.Types.ObjectId, ref: "Venue", required: true },
    venueName: { type: String, required: true, trim: true, maxlength: 120 },
    date: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    community: { type: String, default: "", trim: true, maxlength: 120 },
    whatsapp: { type: String, required: true, trim: true, maxlength: 40 },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "pending",
      index: true,
    },
    adminNote: { type: String, default: "", trim: true, maxlength: 1000 },
    approvedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

BookingSchema.index({ venue: 1, date: 1, status: 1, startTime: 1, endTime: 1 });

export type BookingDoc = mongoose.InferSchemaType<typeof BookingSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const BookingModel =
  mongoose.models.Booking || mongoose.model("Booking", BookingSchema);
