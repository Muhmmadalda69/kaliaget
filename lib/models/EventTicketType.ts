import mongoose, { Schema } from "mongoose";

const EventTicketTypeSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0 },
    quota: { type: Number, required: true, min: 1 },
    reserved: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    salesStart: { type: Date, default: null },
    salesEnd: { type: Date, default: null },
  },
  { timestamps: true }
);

EventTicketTypeSchema.index({ event: 1, sortOrder: 1, name: 1 });

export const EventTicketTypeModel: mongoose.Model<any> =
  mongoose.models.EventTicketType ||
  mongoose.model("EventTicketType", EventTicketTypeSchema);
