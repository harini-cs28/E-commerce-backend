async function debugProducts() {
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

  console.log("\n=== Getting Products from Inventory Overview ===");
  try {
    const res = await fetch(`${baseURL}/inventory/overview`, {
      method: "GET",
      headers: { "Authorization": `Bearer ${adminToken}` }
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) {
      console.log("Products:", JSON.stringify(data.products, null, 2));
    } else console.log("❌ Error:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }

  console.log("\n=== Getting Products from Product Route ===");
  try {
    const res = await fetch(`${baseURL}/products`, {
      method: "GET"
    });
    const data = await res.json();
    console.log("Status:", res.status);
    if (res.ok) {
      console.log("Products:", JSON.stringify(data.slice(0, 3), null, 2));
    } else console.log("❌ Error:", data.error);
  } catch (e) { console.log("❌ Error:", e.message); }
}

debugProducts();