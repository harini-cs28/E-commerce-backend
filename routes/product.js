const express = require("express");
const router = express.Router();
const {
  getProductsAdmin,
  getProducts,
  getProductById,
  getProductBySlug,
  getProductByIdAdmin,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
  publishProduct,
  archiveProduct,
  getProductStats,
  getFilterOptions,
  getRelatedProducts,
} = require("../controllers/productController");
const auth = require("../middlewares/authMiddleware");
const admin = require("../middlewares/adminMiddleware");

// PUBLIC ROUTES - specific routes first
router.get("/", getProducts);
router.get("/filters/:category", getFilterOptions);
router.get("/related/:id", getRelatedProducts);
router.get("/slug/:slug", getProductBySlug);

// Admin routes (must come before /:id)
router.get("/admin/stats", auth, admin, getProductStats);
router.get("/admin", auth, admin, getProductsAdmin);
router.get("/admin/:id", auth, admin, getProductByIdAdmin);
router.post("/", auth, admin, createProduct);
router.put("/:id", auth, admin, updateProduct);
router.delete("/:id", auth, admin, deleteProduct);
router.patch("/:id/toggle", auth, admin, toggleProductStatus);
router.patch("/:id/publish", auth, admin, publishProduct);
router.patch("/:id/archive", auth, admin, archiveProduct);

// Generic ID route LAST
router.get("/:id", getProductById);

module.exports = router;