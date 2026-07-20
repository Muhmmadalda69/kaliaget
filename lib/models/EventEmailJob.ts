import mongoose, { Schema } from "mongoose";

export const EVENT_EMAIL_TYPES = [
  "free_registration_pending",
  "payment_invoice",
  "tickets_approved",
  "registration_rejected",
  "paid_rejected_refund",
] as const;

const EventEmailJobSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "EventOrder", required: true, index: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    type: { type: String, enum: EVENT_EMAIL_TYPES, required: true },
    recipient: { type: String, required: true, trim: true, lowercase: true },
    idempotencyKey: { type: String, required: true, unique: true },
    status: { type: String, enum: ["queued", "processing", "sent", "failed"], default: "queued", index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    providerMessageId: { type: String, default: "" },
    lastError: { type: String, default: "", maxlength: 1000 },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

EventEmailJobSchema.index({ status: 1, nextAttemptAt: 1 });

export const EventEmailJobModel: mongoose.Model<any> =
  mongoose.models.EventEmailJob ||
  mongoose.model("EventEmailJob", EventEmailJobSchema);
