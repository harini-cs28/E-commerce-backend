const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");
const Category = require("./models/Category");

const generateSlug = (name, existingSlugs) => {
  let baseSlug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  let slug = baseSlug;
  let counter = 1;
  while (existingSlugs.has(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  existingSlugs.add(slug);
  return slug;
};

const mapSubcategoryToAttributes = (category, subcategory) => {
  const cat = category?.toLowerCase();
  const sub = subcategory?.toLowerCase();

  if (cat === "fashion") {
    const genderMap = { men: "men", women: "women", boys: "boys", girls: "girls" };
    return {
      fashionAttributes: {
        gender: genderMap[sub] || "unisex",
        fabric: "",
        fit: "regular",
        pattern: "solid",
        sleeveType: "",
        neckType: "",
        occasion: "casual",
        careInstructions: "",
      },
    };
  }

  if (cat === "shoes") {
    const genderMap = { men: "men", women: "women", boys: "boys", girls: "girls" };
    return {
      shoesAttributes: {
        gender: genderMap[sub] || "unisex",
        shoeType: "",
        material: "",
        soleMaterial: "",
        closureType: "",
        heelType: "flat",
        occasion: "casual",
        sizeSystem: "US",
      },
    };
  }

  if (cat === "beauty") {
    const typeMap = {
      skincare: "skincare",
      grooming: "skincare",
      makeup: "lipstick",
      haircare: "skincare",
    };
    return {
      beautyAttributes: {
        productType: typeMap[sub] || "other",
        skinType: "all",
        skinConcern: "all",
        shade: "",
        finish: "",
        ingredients: "",
        netQuantity: "",
        expiryDate: null,
        shelfLife: "",
        suitableFor: "unisex",
        countryOfOrigin: "",
      },
    };
  }

  return {};
};

async function migrateProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("Connected to MongoDB");

    // Get all categories for reference
    const categories = await Category.find({}).lean();
    const categorySlugs = new Set(categories.map(c => c.slug));
    console.log("Available category slugs:", Array.from(categorySlugs));

    // Get all products
    const products = await Product.find({}).lean();
    console.log(`Found ${products.length} products to migrate`);

    // Collect existing slugs to avoid conflicts
    const existingSlugs = new Set(products.map(p => p.slug).filter(Boolean));

    let migrated = 0;
    let skipped = 0;

    for (const product of products) {
      console.log(`\nProcessing: ${product.name} (${product._id})`);

      const updates = {};

      // 1. Generate slug if missing
      if (!product.slug) {
        updates.slug = generateSlug(product.name, existingSlugs);
        console.log(`  Generated slug: ${updates.slug}`);
      }

      // 2. Set status based on isActive (default to draft for old products)
      if (!product.status) {
        // Original products had isActive: undefined, treat as draft
        updates.status = product.isActive === true ? "active" : "draft";
        console.log(`  Set status: ${updates.status}`);
      }

      // 3. Set originalPrice from discountedPrice if missing
      if (!product.originalPrice || product.originalPrice === 0) {
        if (product.discountedPrice && product.discountedPrice > 0 && product.discountedPrice < product.price) {
          updates.originalPrice = product.price;
          console.log(`  Set originalPrice: ${updates.originalPrice} (from discountedPrice)`);
        } else {
          updates.originalPrice = product.price;
          console.log(`  Set originalPrice: ${updates.originalPrice} (same as price)`);
        }
      }

      // 4. Ensure primaryImage is set
      if (!product.primaryImage) {
        if (product.images && product.images.length > 0) {
          updates.primaryImage = product.images[0];
        } else if (product.image) {
          updates.primaryImage = product.image;
        }
        console.log(`  Set primaryImage: ${updates.primaryImage}`);
      }

      // 5. Ensure isActive matches status
      if (product.isActive !== (product.status === "active")) {
        updates.isActive = product.status === "active";
        console.log(`  Synced isActive: ${updates.isActive}`);
      }

      // 6. Add category-specific attributes if missing
      const cat = product.category?.toLowerCase();
      if (cat === "fashion" && !product.fashionAttributes) {
        Object.assign(updates, mapSubcategoryToAttributes("fashion", product.subcategory));
        console.log(`  Added fashionAttributes`);
      } else if (cat === "shoes" && !product.shoesAttributes) {
        Object.assign(updates, mapSubcategoryToAttributes("shoes", product.subcategory));
        console.log(`  Added shoesAttributes`);
      } else if (cat === "beauty" && !product.beautyAttributes) {
        Object.assign(updates, mapSubcategoryToAttributes("beauty", product.subcategory));
        console.log(`  Added beautyAttributes`);
      }

      // 7. Ensure arrays exist
      if (!product.sizes) updates.sizes = [];
      if (!product.colors) updates.colors = [];
      if (!product.tags) updates.tags = [];
      if (!product.variants) updates.variants = [];

      // 8. Set publishedAt if active and not set
      if (product.status === "active" && !product.publishedAt) {
        updates.publishedAt = product.createdAt || new Date();
      }

      // 9. Set metaTitle/metaDescription if missing
      if (!product.metaTitle) {
        updates.metaTitle = product.name.substring(0, 60);
      }
      if (!product.metaDescription) {
        updates.metaDescription = product.description?.substring(0, 160) || product.name;
      }

      if (Object.keys(updates).length > 0) {
        await Product.findByIdAndUpdate(product._id, updates, { runValidators: true });
        console.log(`  ✓ Updated ${Object.keys(updates).length} fields`);
        migrated++;
      } else {
        console.log(`  - No changes needed`);
        skipped++;
      }
    }

    console.log(`\n=== Migration Complete ===`);
    console.log(`Migrated: ${migrated}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Total: ${products.length}`);

    // Verify migration
    const updatedProducts = await Product.find({}).lean();
    console.log("\n=== Verification ===");
    updatedProducts.forEach((p, i) => {
      console.log(`${i+1}. ${p.name} | slug: ${p.slug} | status: ${p.status} | price: ${p.price} | originalPrice: ${p.originalPrice} | stock: ${p.stock} | primaryImage: ${p.primaryImage}`);
    });

  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from MongoDB");
  }
}

migrateProducts();