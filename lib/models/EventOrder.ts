import mongoose, { Schema } from "mongoose";

export const EVENT_ORDER_STATUSES = [
  "payment_pending",
  "payment_expired",
  "payment_failed",
  "pending_approval",
  "paid_pending_approval",
  "approved",
  "rejected",
  "rejected_refund_required",
  "refunded_manual",
] as const;

export const EVENT_PAYMENT_STATUSES = [
  "not_required",
  "pending",
  "paid",
  "expired",
  "failed",
] as const;

const ParticipantSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    ticketType: { type: Schema.Types.ObjectId, ref: "EventTicketType", required: true },
    ticketTypeName: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0 },
    ticketCode: { type: String, default: "", trim: true },
    ticketIssuedAt: { type: Date, default: null },
    ticketRevokedAt: { type: Date, default: null },
    checkedInAt: { type: Date, default: null },
    checkedInBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { _id: true }
);

const EventOrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    accessTokenHash: { type: String, required: true, select: false },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    eventTitle: { type: String, required: true, maxlength: 160 },
    eventSlug: { type: String, required: true, maxlength: 180 },
    eventStartAt: { type: Date, required: true },
    eventLocation: { type: String, required: true, maxlength: 200 },
    pricingMode: { type: String, enum: ["free", "paid"], required: true },
    buyerName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    whatsapp: { type: String, required: true, trim: true, maxlength: 40 },
    community: { type: String, default: "", trim: true, maxlength: 120 },
    participants: { type: [ParticipantSchema], required: true },
    status: { type: String, enum: EVENT_ORDER_STATUSES, required: true, index: true },
    paymentStatus: { type: String, enum: EVENT_PAYMENT_STATUSES, required: true, index: true },
    total: { type: Number, required: true, min: 0 },
    inventoryReserved: { type: Boolean, default: true },
    inventoryReleased: { type: Boolean, default: false },
    reservationExpiresAt: { type: Date, default: null, index: true },
    payment: {
      midtransOrderId: { type: String, default: "", index: true },
      transactionId: { type: String, default: "" },
      transactionStatus: { type: String, default: "" },
      fraudStatus: { type: String, default: "" },
      paymentType: { type: String, default: "" },
      grossAmount: { type: Number, default: 0 },
      snapToken: { type: String, default: "" },
      redirectUrl: { type: String, default: "" },
      paidAt: { type: Date, default: null },
      lastNotificationAt: { type: Date, default: null },
    },
    invoiceNumber: { type: String, default: "", index: true },
    approvedAt: { type: Date, default: null },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    rejectedAt: { type: Date, default: null },
    rejectedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    rejectionReason: { type: String, default: "", maxlength: 1000 },
    refundRequiredAt: { type: Date, default: null },
    refundCompletedAt: { type: Date, default: null },
    refundCompletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    refundNote: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

EventOrderSchema.index({ event: 1, status: 1, createdAt: -1 });
EventOrderSchema.index({ "participants.ticketCode": 1 });

export const EventOrderModel: mongoose.Model<any> =
  mongoose.models.EventOrder || mongoose.model("EventOrder", EventOrderSchema);
