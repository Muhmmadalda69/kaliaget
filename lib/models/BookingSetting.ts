import mongoose, { Schema } from "mongoose";

const BookingSettingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    whatsapp: { type: String, default: "", trim: true, maxlength: 40 },
    confirmationMessage: {
      type: String,
      default: "Halo, saya ingin konfirmasi booking tempat di Kaliaget.",
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

export type BookingSettingDoc = mongoose.InferSchemaType<
  typeof BookingSettingSchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const BookingSettingModel =
  mongoose.models.BookingSetting ||
  mongoose.model("BookingSetting", BookingSettingSchema);
