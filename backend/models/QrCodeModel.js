const { Schema, model } = require("mongoose");

const qrCodeSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    shortCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    destinationUrl: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["url", "campaign", "menu", "product", "event", "social", "other"],
      default: "url",
    },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    maxScans: { type: Number, default: null },
    tags: [{ type: String, trim: true }],
    customization: {
      fgColor: { type: String, default: "#0f172a" },
      bgColor: { type: String, default: "#ffffff" },
      level: { type: String, enum: ["L", "M", "Q", "H"], default: "M" },
      size: { type: Number, default: 220 },
      label: { type: String, default: "" },
    },
    totalScans: { type: Number, default: 0 },
    uniqueScans: { type: Number, default: 0 },
    lastScannedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = model("qrcodes", qrCodeSchema);
