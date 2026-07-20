import mongoose, { Schema } from "mongoose";

const EventCheckInLogSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    order: { type: Schema.Types.ObjectId, ref: "EventOrder", required: true, index: true },
    participantId: { type: Schema.Types.ObjectId, required: true },
    ticketCode: { type: String, required: true, index: true },
    action: { type: String, enum: ["check_in", "undo"], required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

export const EventCheckInLogModel: mongoose.Model<any> =
  mongoose.models.EventCheckInLog ||
  mongoose.model("EventCheckInLog", EventCheckInLogSchema);
