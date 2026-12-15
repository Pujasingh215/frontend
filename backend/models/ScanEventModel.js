const { Schema, model } = require("mongoose");

const scanEventSchema = new Schema(
  {
    qrCodeId: {
      type: Schema.Types.ObjectId,
      ref: "qrcodes",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },
    shortCode: { type: String, required: true, index: true },
    visitorHash: { type: String, required: true, index: true },
    isUnique: { type: Boolean, default: false },
    ipMasked: { type: String, default: "" },
    country: { type: String, default: "Unknown" },
    region: { type: String, default: "Unknown" },
    city: { type: String, default: "Unknown" },
    deviceType: {
      type: String,
      enum: ["Mobile", "Tablet", "Desktop", "Bot", "Unknown"],
      default: "Unknown",
    },
    os: { type: String, default: "Unknown" },
    browser: { type: String, default: "Unknown" },
    referrer: { type: String, default: "Direct" },
    utmSource: { type: String, default: "" },
    utmMedium: { type: String, default: "" },
    utmCampaign: { type: String, default: "" },
    language: { type: String, default: "" },
    scannedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

scanEventSchema.index({ qrCodeId: 1, scannedAt: -1 });
scanEventSchema.index({ userId: 1, scannedAt: -1 });

module.exports = model("scanevents", scanEventSchema);
