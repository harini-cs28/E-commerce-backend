const express = require("express");
const router = express.Router();
const auth = require("../middlewares/authMiddleware");
const admin = require("../middlewares/adminMiddleware");
const {
  getInventoryOverview,
  getInventoryLogs,
  adjustStock,
  bulkAdjustStock,
  getLowStockProducts,
  updateVariantStock,
} = require("../controllers/inventoryController");

// All routes require admin authentication
router.use(auth);
router.use(admin);

// Inventory overview & alerts
router.get("/overview", getInventoryOverview);
router.get("/low-stock", getLowStockProducts);

// Inventory logs
router.get("/logs/:productId", getInventoryLogs);

// Stock adjustments
router.post("/adjust", adjustStock);
router.post("/bulk-adjust", bulkAdjustStock);

// Variant-specific stock update
router.put("/variant/:productId/:variantSku", updateVariantStock);

module.exports = router;