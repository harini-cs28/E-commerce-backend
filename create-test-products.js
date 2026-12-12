async function createTestProducts() {
  const baseURL = "http://localhost:4000";
  let adminToken = "";

  console.log("=== Testing Admin Login ===");
  try {
    const res = await fetch(`${baseURL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@urbanstyle.com", password: "NewAdmin@456" })
    });
    const data = await res.json();
    if (res.ok) {
      adminToken = data.token;
      console.log("✅ Admin Login:", data.message);
    } else {
      console.log("❌ Admin Login:", data.message);
      return;
    }
  } catch (e) { console.log("❌ Error:", e.message); return; }

  // Create a test product
  console.log("\n=== Creating Test Product ===");
  try {
    const res = await fetch(`${baseURL}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: "UrbanStyle Cotton T-Shirt",
        description: "Premium cotton t-shirt with urban design",
        price: 29.99,
        discountedPrice: 24.99,
        images: ["https://example.com/tshirt1.jpg", "https://example.com/tshirt2.jpg"],
        category: "fashion",
        subcategory: "men",
        brand: "UrbanStyle",
        stock: 50,
        variants: [
          { size: "S", color: "Black", stock: 10, sku: "UST-S-BLK", price: 29.99 },
          { size: "M", color: "Black", stock: 15, sku: "UST-M-BLK", price: 29.99 },
          { size: "L", color: "Black", stock: 12, sku: "UST-L-BLK", price: 29.99 },
          { size: "S", color: "White", stock: 8, sku: "UST-S-WHT", price: 29.99 },
          { size: "M", color: "White", stock: 5, sku: "UST-M-WHT", price: 29.99 }
        ],
        sizes: ["S", "M", "L", "XL"],
        colors: ["Black", "White", "Gray"],
        isActive: true,
        isFeatured: true,
        tags: ["cotton", "casual", "summer"]
      })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Product Created:", data.product.name, "ID:", data.product._id);
    else console.log("❌ Create Product:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  // Create another product with low stock
  console.log("\n=== Creating Low Stock Product ===");
  try {
    const res = await fetch(`${baseURL}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: "UrbanStyle Denim Jeans",
        description: "Classic fit denim jeans",
        price: 59.99,
        discountedPrice: 49.99,
        images: ["https://example.com/jeans1.jpg"],
        category: "fashion",
        subcategory: "men",
        brand: "UrbanStyle",
        stock: 3,
        variants: [
          { size: "30", color: "Blue", stock: 1, sku: "USJ-30-BLU", price: 59.99 },
          { size: "32", color: "Blue", stock: 2, sku: "USJ-32-BLU", price: 59.99 }
        ],
        sizes: ["30", "32", "34"],
        colors: ["Blue", "Black"],
        isActive: true,
        isFeatured: false,
        tags: ["denim", "jeans", "casual"]
      })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Product Created:", data.product.name, "ID:", data.product._id);
    else console.log("❌ Create Product:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  // Create out of stock product
  console.log("\n=== Creating Out of Stock Product ===");
  try {
    const res = await fetch(`${baseURL}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: "UrbanStyle Hoodie",
        description: "Warm hoodie for winter",
        price: 79.99,
        discountedPrice: 69.99,
        images: ["https://example.com/hoodie1.jpg"],
        category: "fashion",
        subcategory: "men",
        brand: "UrbanStyle",
        stock: 0,
        variants: [
          { size: "M", color: "Gray", stock: 0, sku: "USH-M-GRY", price: 79.99 },
          { size: "L", color: "Gray", stock: 0, sku: "USH-L-GRY", price: 79.99 }
        ],
        sizes: ["M", "L", "XL"],
        colors: ["Gray", "Black"],
        isActive: true,
        isFeatured: true,
        tags: ["hoodie", "winter", "warm"]
      })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Product Created:", data.product.name, "ID:", data.product._id);
    else console.log("❌ Create Product:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }
}

createTestProducts();