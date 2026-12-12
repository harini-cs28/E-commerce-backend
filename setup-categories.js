const mongoose = require("mongoose");
require("dotenv").config();

const Category = require("./models/Category");

async function setupCategories() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("Connected to MongoDB");

    // Drop existing indexes to recreate
    await Category.collection.dropIndexes();
    console.log("Dropped existing indexes");

    // Clear existing test categories (electronics, phones, android)
    await Category.deleteMany({ slug: { $in: ["electronics", "phones", "android"] } });
    console.log("Cleared test categories");

    // Create main categories
    const fashion = await Category.findOneAndUpdate(
      { slug: "fashion" },
      { 
        name: "Fashion", 
        slug: "fashion", 
        description: "Clothing and apparel for everyone",
        isActive: true,
        sortOrder: 1,
      },
      { upsert: true, new: true }
    );
    console.log("✓ Fashion category:", fashion._id);

    const shoes = await Category.findOneAndUpdate(
      { slug: "shoes" },
      { 
        name: "Shoes", 
        slug: "shoes", 
        description: "Footwear for all occasions",
        isActive: true,
        sortOrder: 2,
      },
      { upsert: true, new: true }
    );
    console.log("✓ Shoes category:", shoes._id);

    const beauty = await Category.findOneAndUpdate(
      { slug: "beauty" },
      { 
        name: "Makeup & Beauty", 
        slug: "beauty", 
        description: "Beauty and personal care products",
        isActive: true,
        sortOrder: 3,
      },
      { upsert: true, new: true }
    );
    console.log("✓ Beauty category:", beauty._id);

    // Fashion subcategories
    const fashionSubs = [
      { name: "Men", slug: "men", parent: fashion._id, order: 1 },
      { name: "Women", slug: "women", parent: fashion._id, order: 2 },
      { name: "Boys", slug: "boys", parent: fashion._id, order: 3 },
      { name: "Girls", slug: "girls", parent: fashion._id, order: 4 },
    ];

    for (const sub of fashionSubs) {
      const cat = await Category.findOneAndUpdate(
        { slug: sub.slug, parentCategory: fashion._id },
        { 
          name: sub.name, 
          slug: sub.slug, 
          description: `${sub.name} fashion`,
          parentCategory: fashion._id,
          isActive: true,
          sortOrder: sub.order,
        },
        { upsert: true, new: true }
      );
      console.log(`✓ Fashion subcategory: ${cat.name} (${cat.slug})`);
    }

    // Shoes subcategories
    const shoesSubs = [
      { name: "Men", slug: "men", parent: shoes._id, order: 1 },
      { name: "Women", slug: "women", parent: shoes._id, order: 2 },
      { name: "Boys", slug: "boys", parent: shoes._id, order: 3 },
      { name: "Girls", slug: "girls", parent: shoes._id, order: 4 },
    ];

    for (const sub of shoesSubs) {
      const cat = await Category.findOneAndUpdate(
        { slug: sub.slug, parentCategory: shoes._id },
        { 
          name: sub.name, 
          slug: sub.slug, 
          description: `${sub.name} shoes`,
          parentCategory: shoes._id,
          isActive: true,
          sortOrder: sub.order,
        },
        { upsert: true, new: true }
      );
      console.log(`✓ Shoes subcategory: ${cat.name} (${cat.slug})`);
    }

    // Beauty subcategories
    const beautySubs = [
      { name: "Skincare", slug: "skincare", parent: beauty._id, order: 1 },
      { name: "Makeup", slug: "makeup", parent: beauty._id, order: 2 },
      { name: "Haircare", slug: "haircare", parent: beauty._id, order: 3 },
      { name: "Grooming", slug: "grooming", parent: beauty._id, order: 4 },
    ];

    for (const sub of beautySubs) {
      const cat = await Category.findOneAndUpdate(
        { slug: sub.slug, parentCategory: beauty._id },
        { 
          name: sub.name, 
          slug: sub.slug, 
          description: `${sub.name} products`,
          parentCategory: beauty._id,
          isActive: true,
          sortOrder: sub.order,
        },
        { upsert: true, new: true }
      );
      console.log(`✓ Beauty subcategory: ${cat.name} (${cat.slug})`);
    }

    // Verify all categories
    const allCats = await Category.find({}).lean();
    console.log("\n=== All Categories ===");
    allCats.forEach(c => {
      console.log(`${c.name} (${c.slug}) - parent: ${c.parentCategory || 'none'} - active: ${c.isActive}`);
    });

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from MongoDB");
  }
}

setupCategories();