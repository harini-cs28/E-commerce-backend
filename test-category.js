async function testCategoryAPI() {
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

  console.log("\n=== Testing Create Category (Electronics) ===");
  try {
    const res = await fetch(`${baseURL}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
      body: JSON.stringify({ name: "Electronics", description: "Electronic devices", isActive: true })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Category Created:", data.category.name, data.category.slug);
    else console.log("❌ Create Category:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Create Subcategory (Phones under Electronics) ===");
  try {
    const res = await fetch(`${baseURL}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
      body: JSON.stringify({ name: "Phones", description: "Smartphones", parentCategory: "electronics", isActive: true })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Subcategory Created:", data.category.name, data.category.slug, "parent:", data.category.parentCategory);
    else console.log("❌ Create Subcategory:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Create Sub-subcategory (Android under Phones) ===");
  try {
    const res = await fetch(`${baseURL}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}` },
      body: JSON.stringify({ name: "Android", description: "Android phones", parentCategory: "phones", isActive: true })
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Sub-subcategory Created:", data.category.name, data.category.slug, "parent:", data.category.parentCategory);
    else console.log("❌ Create Sub-subcategory:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Get Categories (Admin) ===");
  try {
    const res = await fetch(`${baseURL}/categories`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Categories:", data.categories.length, "categories found");
    else console.log("❌ Get Categories:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Get Categories (Public) ===");
  try {
    const res = await fetch(`${baseURL}/categories/public`);
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) console.log("✅ Public Categories:", data.length, "categories found");
    else console.log("❌ Get Public Categories:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Testing Get Category Tree ===");
  try {
    const res = await fetch(`${baseURL}/categories/tree`);
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) {
      console.log("✅ Category Tree:", data.length, "root categories");
      data.forEach(cat => {
        console.log(`  - ${cat.name} (${cat.slug})`);
        if (cat.children && cat.children.length > 0) {
          cat.children.forEach(child => {
            console.log(`    └─ ${child.name} (${child.slug})`);
            if (child.children && child.children.length > 0) {
              child.children.forEach(gc => console.log(`       └─ ${gc.name} (${gc.slug})`));
            }
          });
        }
      });
    } else console.log("❌ Get Tree:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }
}

testCategoryAPI();