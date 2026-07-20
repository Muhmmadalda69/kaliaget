import mongoose, { Schema } from "mongoose";

const EventSettingSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    popupEnabled: { type: Boolean, default: false },
    popupEventId: { type: Schema.Types.ObjectId, ref: "Event", default: null },
    emailFromName: { type: String, default: "Kaliaget Event", maxlength: 120 },
    emailReplyTo: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: true }
);

export const EventSettingModel: mongoose.Model<any> =
  mongoose.models.EventSetting ||
  mongoose.model("EventSetting", EventSettingSchema);
