import mongoose, { Schema } from "mongoose";

const AuditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    entityType: { type: String, required: true, trim: true, maxlength: 80 },
    entityId: { type: String, required: true, trim: true, index: true },
    beforeStatus: { type: String, default: "", maxlength: 80 },
    afterStatus: { type: String, default: "", maxlength: 80 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const AuditLogModel: mongoose.Model<any> =
  mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema);
