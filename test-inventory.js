async function testInventoryAPI() {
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

  console.log("\n=== Testing Inventory Overview ===");
  try {
    const res = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) {
      console.log("✅ Inventory Overview:", data.products.length, "products, low:", data.summary.lowStock, "out:", data.summary.outOfStock, "total:", data.summary.totalProducts);
    } else console.log("❌ Get Overview:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Low Stock Products ===");
  try {
    const res = await fetch(`${baseURL}/inventory/low-stock`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) {
      console.log("✅ Low Stock Products:", data.lowStockProducts.length, "products,", data.lowStockVariants.length, "variants, threshold:", data.threshold);
      data.lowStockVariants.forEach(v => console.log(`  Variant: ${v.productName} - ${v.variant.size}/${v.variant.color} (${v.variant.sku}) stock: ${v.variant.stock}`));
    } else console.log("❌ Get Low Stock:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Stock Adjustment (main product) ===");
  try {
    const productsRes = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const productsData = await productsRes.json();
    if (productsData.products.length > 0) {
      const product = productsData.products[0];
      console.log("Adjusting stock for:", product.name, "(stock:", product.stock + ")");
      
      const res = await fetch(`${baseURL}/inventory/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
        body: JSON.stringify({ productId: product._id, quantityChange: 5, type: "restock", reason: "Test restock" })
      });
      const data = await res.json();
      console.log("Status:", res.status);
      if (res.ok) console.log("✅ Stock Adjusted:", data.product.name, "new stock:", data.product.stock, "logId:", data.log._id);
      else console.log("❌ Adjust Stock:", data.error);
    } else {
      console.log("No products to adjust");
    }
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Stock Adjustment (variant) ===");
  try {
    const productsRes = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const productsData = await productsRes.json();
    // Find product with variants
    const productWithVariants = productsData.products.find(p => p.variants && p.variants.length > 0);
    if (productWithVariants) {
      const variant = productWithVariants.variants[0];
      console.log("Adjusting variant stock for:", productWithVariants.name, "variant:", variant.size, variant.color, "(stock:", variant.stock + ")");
      
      const res = await fetch(`${baseURL}/inventory/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
        body: JSON.stringify({ productId: productWithVariants._id, variantSku: variant.sku, quantityChange: 10, type: "restock", reason: "Test variant restock" })
      });
      const data = await res.json();
      console.log("Status:", res.status);
      if (res.ok) console.log("✅ Variant Stock Adjusted:", data.product.name, "variant stock:", data.product.variants.find(v => v.sku === variant.sku)?.stock);
      else console.log("❌ Adjust Variant Stock:", data.error);
    } else {
      console.log("No products with variants to adjust");
    }
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Bulk Adjust ===");
  try {
    const productsRes = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const productsData = await productsRes.json();
    if (productsData.products.length >= 2) {
      const adj1 = { productId: productsData.products[0]._id, quantityChange: 3, type: "restock", reason: "Bulk test 1" };
      const adj2 = { productId: productsData.products[1]._id, quantityChange: -2, type: "adjustment", reason: "Bulk test 2" };
      
      const res = await fetch(`${baseURL}/inventory/bulk-adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
        body: JSON.stringify({ adjustments: [adj1, adj2] })
      });
      const data = await res.json();
      console.log("Status:", res.status);
      if (res.ok) console.log("✅ Bulk Adjust:", data.message, "results:", data.results.length, "errors:", data.errors.length);
      else console.log("❌ Bulk Adjust:", data.error);
    } else {
      console.log("Not enough products for bulk adjust");
    }
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Inventory Logs ===");
  try {
    const productsRes = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const productsData = await productsRes.json();
    if (productsData.products.length > 0) {
      const product = productsData.products[0];
      const res = await fetch(`${baseURL}/inventory/logs/${product._id}`, {
        method: "GET",
        headers: { "Authorization": `Bearer ${adminToken}` }
      });
      const data = await res.json();
      console.log("Status:", res.status);
      if (res.ok) console.log("✅ Inventory Logs:", data.logs.length, "logs for", product.name);
      else console.log("❌ Get Logs:", data.error);
    } else {
      console.log("No products to get logs for");
    }
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Update Variant Stock ===");
  try {
    const productsRes = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const productsData = await productsRes.json();
    const productWithVariants = productsData.products.find(p => p.variants && p.variants.length > 0);
    if (productWithVariants) {
      const variant = productWithVariants.variants[0];
      console.log("Updating variant stock for:", productWithVariants.name, "variant:", variant.size, variant.color, "(stock:", variant.stock + ")");
      
      const res = await fetch(`${baseURL}/inventory/variant/${productWithVariants._id}/${variant.sku}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
        body: JSON.stringify({ stock: 25, price: 34.99 })
      });
      const data = await res.json();
      console.log("Status:", res.status);
      if (res.ok) console.log("✅ Variant Updated:", data.variant.sku, "stock:", data.variant.stock, "price:", data.variant.price);
      else console.log("❌ Update Variant:", data.error);
    } else {
      console.log("No products with variants to update");
    }
  } catch (e) { console.log("❌ Error:", e.message); }
}

testInventoryAPI();