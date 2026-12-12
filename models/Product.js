const mongoose = require("mongoose");

// Variant schema - flexible for fashion sizes/colors, shoe sizes, makeup shades
const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true, index: true },
    size: { type: String, trim: true },           // Fashion: S,M,L / Shoes: 7,8,9 / Makeup: N/A
    color: { type: String, trim: true },          // Fashion/Shoes: Black, White / Makeup: N/A
    shade: { type: String, trim: true },          // Makeup: Red, Nude, etc.
    // Additional flexible option fields for any category
    option1Name: { type: String, trim: true },
    option1Value: { type: String, trim: true },
    option2Name: { type: String, trim: true },
    option2Value: { type: String, trim: true },
    stock: { type: Number, default: 0, min: 0 },
    price: { type: Number, min: 0 },              // Optional price override
    originalPrice: { type: Number, min: 0 },      // Optional original price override
    image: { type: String, trim: true },          // Optional variant-specific image
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

// Category-specific attributes - flexible but validated
const fashionAttributesSchema = new mongoose.Schema(
  {
    gender: { type: String, enum: ["men", "women", "boys", "girls", "unisex"], trim: true },
    fabric: { type: String, trim: true },
    fit: { type: String, enum: ["regular", "slim", "loose", "oversized", "skinny", "straight", "relaxed"], trim: true },
    pattern: { type: String, enum: ["solid", "striped", "floral", "geometric", "abstract", "animal", "plaid", "polka-dot", "other"], trim: true },
    sleeveType: { type: String, enum: ["", "sleeveless", "short", "long", "three-quarter", "cap", "bell", "raglan", "kimono"], trim: true, default: "" },
    neckType: { type: String, enum: ["", "crew", "v-neck", "scoop", "boat", "high", "turtleneck", "cowl", "off-shoulder", "halter", "sweetheart"], trim: true, default: "" },
    occasion: { type: String, enum: ["casual", "formal", "party", "work", "sports", "wedding", "festival", "beach", "travel"], trim: true },
    careInstructions: { type: String, trim: true },
  },
  { _id: false }
);

const shoesAttributesSchema = new mongoose.Schema(
  {
    gender: { type: String, enum: ["men", "women", "boys", "girls", "unisex"], trim: true },
    shoeType: { type: String, enum: ["", "sneakers", "heels", "sandals", "flats", "boots", "formal", "loafers", "oxfords", "derby", "brogues", "mules", "clogs", "espadrilles"], trim: true, default: "" },
    material: { type: String, enum: ["", "leather", "suede", "canvas", "mesh", "synthetic", "patent", "velvet", "knit", "rubber", "cork"], trim: true, default: "" },
    soleMaterial: { type: String, enum: ["", "rubber", "leather", "eva", "tpu", "crepe", "cork", "jute"], trim: true, default: "" },
    closureType: { type: String, enum: ["", "lace-up", "slip-on", "velcro", "zipper", "buckle", "elastic", "boots"], trim: true, default: "" },
    heelType: { type: String, enum: ["flat", "low", "mid", "high", "stiletto", "block", "wedge", "platform", "kitten"], trim: true },
    occasion: { type: String, enum: ["casual", "formal", "party", "work", "sports", "wedding", "outdoor", "beach"], trim: true },
    sizeSystem: { type: String, enum: ["US", "UK", "EU", "CM"], trim: true, default: "US" },
  },
  { _id: false }
);

const beautyAttributesSchema = new mongoose.Schema(
  {
    productType: { type: String, enum: ["", "lipstick", "foundation", "skincare", "eye-makeup", "mascara", "perfume", "beauty-tools", "concealer", "blush", "highlighter", "primer", "setting-spray", "lip-gloss", "lip-liner", "eyeliner", "eyeshadow", "eyebrow", "nail-polish", "face-mask", "cleanser", "toner", "moisturizer", "serum", "sunscreen", "exfoliator", "other"], trim: true, default: "" },
    skinType: { type: String, enum: ["", "normal", "dry", "oily", "combination", "sensitive", "all", "mature", "acne-prone"], trim: true, default: "" },
    skinConcern: { type: String, enum: ["", "aging", "acne", "dark-spots", "dryness", "oil-control", "pores", "redness", "dullness", "texture", "all"], trim: true, default: "" },
    shade: { type: String, trim: true },
    finish: { type: String, enum: ["", "matte", "satin", "glossy", "shimmer", "metallic", "natural", "dewy", "radiant", "velvet", "cream", "powder", "liquid"], trim: true, default: "" },
    ingredients: { type: String, trim: true },
    netQuantity: { type: String, trim: true },
    expiryDate: { type: Date },
    shelfLife: { type: String, trim: true },
    suitableFor: { type: String, enum: ["men", "women", "unisex", "kids"], trim: true, default: "unisex" },
    countryOfOrigin: { type: String, trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: "", trim: true },
    shortDescription: { type: String, default: "", trim: true, maxlength: 500 },

    // Pricing
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: 0, min: 0 },  // Must be >= price when > 0

    // Media
    images: [{ type: String, trim: true }],
    primaryImage: { type: String, trim: true },  // For quick access

    // Category hierarchy - references Category model by slug
    category: { type: String, required: true, trim: true, index: true },
    subcategory: { type: String, required: true, trim: true },

    // Brand
    brand: { type: String, trim: true, index: true },

    // SKU at product level (for simple products without variants)
    sku: { type: String, trim: true, index: true, sparse: true },

    // Status workflow
    status: { 
      type: String, 
      enum: ["draft", "active", "archived"], 
      default: "draft", 
      index: true 
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },  // Legacy compatibility

    // Variants - optional
    variants: [variantSchema],

    // Simple product fields (for products without variants)
    stock: { type: Number, default: 0, min: 0 },
    sizes: [{ type: String, trim: true }],
    colors: [{ type: String, trim: true }],

    // Category-specific attributes (only one set will be populated based on category)
    fashionAttributes: fashionAttributesSchema,
    shoesAttributes: shoesAttributesSchema,
    beautyAttributes: beautyAttributesSchema,

    // Tags for filtering/search
    tags: [{ type: String, trim: true, lowercase: true }],

    // SEO
    metaTitle: { type: String, trim: true, maxlength: 60 },
    metaDescription: { type: String, trim: true, maxlength: 160 },

    // Audit
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    publishedAt: { type: Date },
    archivedAt: { type: Date },
  },
  { timestamps: true }
);

// Indexes
productSchema.index({ name: "text", description: "text", brand: "text", tags: "text" });
productSchema.index({ category: 1, subcategory: 1 });
productSchema.index({ status: 1, isActive: 1, isFeatured: 1 });
productSchema.index({ category: 1, status: 1, isActive: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ "variants.sku": 1 });

// Virtual for discount percentage
productSchema.virtual("discountPercentage").get(function () {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

// Virtual for available stock (aggregate from variants or product level)
productSchema.virtual("availableStock").get(function () {
  if (this.variants && this.variants.length > 0) {
    return this.variants.reduce((sum, v) => sum + (v.isActive ? v.stock : 0), 0);
  }
  return this.stock;
});

// Virtual for has variants
productSchema.virtual("hasVariants").get(function () {
  return this.variants && this.variants.length > 0;
});

// Pre-save middleware: generate slug if not provided
productSchema.pre("save", async function () {
  if (!this.slug && this.name) {
    const baseSlug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    
    let slug = baseSlug;
    let counter = 1;
    const Product = this.constructor;
    
    while (await Product.findOne({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }
    this.slug = slug;
  }

  // Set primary image from first image if not set
  if (!this.primaryImage && this.images && this.images.length > 0) {
    this.primaryImage = this.images[0];
  }

  // Handle status transitions
  if (this.isModified("status")) {
    if (this.status === "active" && !this.publishedAt) {
      this.publishedAt = new Date();
    } else if (this.status === "archived" && !this.archivedAt) {
      this.archivedAt = new Date();
    }
  }

  // Sync legacy isActive with status
  if (this.isModified("status")) {
    this.isActive = this.status === "active";
  }

  // Validate originalPrice >= price when discount applied
  if (this.originalPrice && this.originalPrice < this.price) {
    throw new Error("Original price cannot be less than selling price");
  }

  // Validate variant SKUs are unique within product
  if (this.variants && this.variants.length > 0) {
    const skuSet = new Set();
    for (const variant of this.variants) {
      if (variant.sku) {
        if (skuSet.has(variant.sku)) {
          throw new Error("Duplicate variant SKU: " + variant.sku);
        }
        skuSet.add(variant.sku);
      }
    }
  }
});

// Pre-save: validate category-specific attributes
productSchema.pre("save", async function () {
  const category = this.category?.toLowerCase();
  
  // Clear irrelevant attributes based on category
  if (category === "fashion") {
    this.shoesAttributes = undefined;
    this.beautyAttributes = undefined;
  } else if (category === "shoes") {
    this.fashionAttributes = undefined;
    this.beautyAttributes = undefined;
  } else if (category === "beauty" || category === "makeup & beauty") {
    this.fashionAttributes = undefined;
    this.shoesAttributes = undefined;
  }
});

// Method to get relevant attributes based on category
productSchema.methods.getCategoryAttributes = function () {
  const category = this.category?.toLowerCase();
  if (category === "fashion") return this.fashionAttributes;
  if (category === "shoes") return this.shoesAttributes;
  if (category === "beauty" || category === "makeup & beauty") return this.beautyAttributes;
  return {};
};

// Method to check if variant is available
productSchema.methods.isVariantAvailable = function (variantSku) {
  if (!this.variants || this.variants.length === 0) {
    return this.stock > 0 && this.isActive && this.status === "active";
  }
  const variant = this.variants.find(v => v.sku === variantSku);
  return variant ? variant.isActive && variant.stock > 0 : false;
};

// Static method to get filterable attributes for a category
productSchema.statics.getFilterableAttributes = function (category) {
  const cat = category?.toLowerCase();
  if (cat === "fashion") {
    return ["size", "color", "brand", "price", "fabric", "fit", "gender", "pattern", "occasion"];
  }
  if (cat === "shoes") {
    return ["size", "color", "brand", "price", "material", "shoeType", "gender", "heelType", "occasion"];
  }
  if (cat === "beauty" || cat === "makeup & beauty") {
    return ["productType", "brand", "skinType", "shade", "finish", "price", "suitableFor"];
  }
  return ["size", "color", "brand", "price"];
};

module.exports = mongoose.model("Product", productSchema);