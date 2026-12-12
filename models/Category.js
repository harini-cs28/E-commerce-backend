const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    parentCategory: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    metaTitle: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
  },
  { timestamps: true }
);

categorySchema.index({ parentCategory: 1 });
categorySchema.index({ slug: 1 });
// Compound unique index: name + parentCategory (allows same name under different parents)
categorySchema.index({ name: 1, parentCategory: 1 }, { unique: true });

module.exports = mongoose.model("Category", categorySchema);