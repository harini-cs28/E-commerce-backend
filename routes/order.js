const express = require("express");
const router = express.Router();
const auth = require("../middlewares/authMiddleware");
const admin = require("../middlewares/adminMiddleware");
const {createOrder, getMyOrders, getAllOrders, getOrderById, updateOrderStatus, getTrendingProducts, getBestSellers, getNewArrivals} = require("../controllers/orderController");

// Create order (User)
router.post("/", auth, createOrder);

// Get logged-in user orders
router.get("/", auth, getMyOrders);

// Get all orders (Admin)
router.get("/admin", auth, admin, getAllOrders);

// Get single order by ID (User can only access their own orders)
router.get("/:id", auth, getOrderById);

// Update order status (Admin)
router.put("/:id/status", auth, admin, updateOrderStatus);

// TRENDING RIGHT NOW — actual sales/view metrics (top products by completed orders)
router.get("/trending", auth, async (req, res) => {
  try {
    const trending = await getTrendingProducts(req.user.id);
    res.status(200).json(trending);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// BEST SELLERS — actual completed sales (top products by quantity sold)
router.get("/best-sellers", auth, async (req, res) => {
  try {
    const bestSellers = await getBestSellers(req.user.id);
    res.status(200).json(bestSellers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// NEW ARRIVALS — products created after their first order (createdAt > order.createdAt)
router.get("/new-arrivals", auth, async (req, res) => {
  try {
    const arrivals = await getNewArrivals(req.user.id);
    res.status(200).json(arrivals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;