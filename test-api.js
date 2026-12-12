async function testAPI() {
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

  console.log("\n=== Testing Create Product (Shoes) ===");
  try {
    const res = await fetch(`${baseURL}/products`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json", 
        Authorization: `Bearer ${adminToken}` 
      },
      body: JSON.stringify({
        name: "Test Running Shoes",
        description: "Comfortable running shoes",
        price: 2999,
        originalPrice: 3499,
        images: ["https://example.com/shoes1.jpg"],
        category: "shoes",
        subcategory: "men",
        brand: "TestBrand",
        stock: 15,
        sizes: ["8", "9", "10", "11"],
        colors: ["Black", "White"],
        status: "active",
        shoesAttributes: {
          gender: "men",
          shoeType: "sneakers",
          material: "mesh",
          soleMaterial: "rubber",
          closureType: "lace-up",
          heelType: "flat",
          occasion: "sports",
          sizeSystem: "US",
        }
      })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Created:", data.product.name, "slug:", data.product.slug, "status:", data.product.status);
    else console.log("❌ Error:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Create Product (Beauty) ===");
  try {
    const res = await fetch(`${baseURL}/products`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json", 
        Authorization: `Bearer ${adminToken}` 
      },
      body: JSON.stringify({
        name: "Test Lipstick",
        description: "Long-lasting matte lipstick",
        price: 499,
        originalPrice: 699,
        images: ["https://example.com/lipstick1.jpg"],
        category: "beauty",
        subcategory: "makeup",
        brand: "TestBrand",
        stock: 50,
        sizes: [],
        colors: ["Red", "Pink", "Nude"],
        status: "active",
        beautyAttributes: {
          productType: "lipstick",
          skinType: "all",
          skinConcern: "all",
          shade: "Red",
          finish: "matte",
          ingredients: "Vitamin E, Shea Butter",
          netQuantity: "3.5g",
          shelfLife: "24M",
          suitableFor: "women",
          countryOfOrigin: "India",
        }
      })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Created:", data.product.name, "slug:", data.product.slug, "status:", data.product.status);
    else console.log("❌ Error:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Admin Products API ===");
  try {
    const res = await fetch(`${baseURL}/products/admin`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) {
      console.log("Products count:", data.products?.length);
      data.products?.forEach(p => console.log(`  - ${p.name} (${p.category}/${p.subcategory}) status: ${p.status}`));
    } else {
      console.log("Error:", JSON.stringify(data, null, 2));
    }
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Public Products API ===");
  try {
    const res = await fetch(`${baseURL}/products`);
    const data = await res.json();
    console.log("Status:", res.status);
    console.log("Products count:", data.products?.length);
    data.products?.forEach(p => console.log(`  - ${p.name} (${p.category}) price: ${p.price} stock: ${p.stock}`));
  } catch (e) { console.log("❌ Error:", e.message); }
}

testAPI();