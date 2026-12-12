const express = require("express");
const router = express.Router();
const {
  getCategories,
  getCategoriesPublic,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryTree,
} = require("../controllers/categoryController");
const auth = require("../middlewares/authMiddleware");
const admin = require("../middlewares/adminMiddleware");

// PUBLIC ROUTES
router.get("/public", getCategoriesPublic);
router.get("/tree", getCategoryTree);

// ADMIN ROUTES
router.get("/", auth, admin, getCategories);
router.get("/:id", auth, admin, getCategoryById);
router.post("/", auth, admin, createCategory);
router.put("/:id", auth, admin, updateCategory);
router.delete("/:id", auth, admin, deleteCategory);

module.exports = router;