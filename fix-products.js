const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");

async function fixProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("Connected to MongoDB");

    // Fix original 13 products: set to active, add default stock
    const originalProducts = await Product.find({
      _id: {
        $in: [
          "6942ce76d28a2a1852c90715", // Anarkali Printed Kurti
          "6942d080d28a2a1852c9071c", // High Waist Straight Fit Jeans
          "6942d0a1d28a2a1852c90720", // Slim Fit Casual Cotton Shirt
          "6942d0b1d28a2a1852c90722", // Printed Hoodie Sweatshirt
          "6942d0e4d28a2a1852c90724", // Party Wear Frock Dress
          "6942d0f9d28a2a1852c90726", // Slip-On Loafers
          "6942d104d28a2a1852c90728", // Lightweight Running Shoes
          "6942d10dd28a2a1852c9072a", // Block Heel Sandals
          "6942d11ed28a2a1852c9072c", // Chunky Sole Sneakers
          "6942d134d28a2a1852c9072e", // Hydrating Face Moisturizer
          "6942d13dd28a2a1852c90730", // Sunscreen SPF 50 PA+++
          "6942d148d28a2a1852c90732", // Beard Growth Oil
          "6942d153d28a2a1852c90734", // Anti-Hairfall Shampoo
        ]
      }
    });

    console.log(`Found ${originalProducts.length} original products to fix`);

    for (const product of originalProducts) {
      const updates = {
        status: "active",
        isActive: true,
        stock: product.variants && product.variants.length > 0 ? 0 : Math.floor(Math.random() * 50) + 10,
        publishedAt: product.createdAt,
      };
      
      // If product has variants, set stock on variants
      if (product.variants && product.variants.length > 0) {
        updates.variants = product.variants.map(v => ({
          ...v,
          stock: v.stock || Math.floor(Math.random() * 20) + 5,
          isActive: true,
        }));
      }

      await Product.findByIdAndUpdate(product._id, updates);
      console.log(`✓ Fixed: ${product.name} - status: active, stock: ${updates.stock}`);
    }

    // Fix test products: ensure isActive is true
    const testProducts = await Product.find({
      _id: {
        $in: [
          "6b183775acdc3dd2d220388c", // UrbanStyle Cotton T-Shirt
          "6b183775acdc3dd2d2203890", // UrbanStyle Denim Jeans
          "6b183775acdc3dd2d2203894", // UrbanStyle Hoodie
        ]
      }
    });

    console.log(`\nFound ${testProducts.length} test products to fix`);

    for (const product of testProducts) {
      if (!product.isActive) {
        await Product.findByIdAndUpdate(product._id, { isActive: true });
        console.log(`✓ Fixed isActive: ${product.name}`);
      }
    }

    // Verify all products
    const allProducts = await Product.find({}).lean();
    console.log("\n=== Final Verification ===");
    allProducts.forEach((p, i) => {
      console.log(`${i+1}. ${p.name} | status: ${p.status} | isActive: ${p.isActive} | stock: ${p.stock} | variants: ${p.variants?.length || 0}`);
    });

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from MongoDB");
  }
}

fixProducts();