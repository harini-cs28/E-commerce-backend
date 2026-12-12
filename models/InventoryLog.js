const mongoose = require("mongoose");

const inventoryLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    variant: {
      size: { type: String },
      color: { type: String },
      sku: { type: String }
    },
    type: { type: String, enum: ["adjustment", "sale", "return", "restock", "damage", "transfer"], required: true },
    quantityChange: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: { type: String, default: "" },
    reference: { type: String, default: "" },
    referenceModel: { type: String, enum: ["Order", "Return", "Manual", "Transfer"], default: "Manual" },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

inventoryLogSchema.index({ product: 1, createdAt: -1 });
inventoryLogSchema.index({ performedBy: 1, createdAt: -1 });

module.exports = mongoose.model("InventoryLog", inventoryLogSchema);