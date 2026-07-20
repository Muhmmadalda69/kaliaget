import mongoose, { Schema } from "mongoose";

const EventInvoiceSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "EventOrder", required: true, unique: true },
    invoiceNumber: { type: String, required: true, unique: true },
    contentType: { type: String, default: "application/pdf" },
    data: { type: Buffer, required: true },
    issuedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

export const EventInvoiceModel: mongoose.Model<any> =
  mongoose.models.EventInvoice ||
  mongoose.model("EventInvoice", EventInvoiceSchema);
