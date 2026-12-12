const express = require("express");
const { register, login, changePassword, getAdminProfile, updateAdminProfile, forgotPassword, resetPassword } = require("../controllers/authController");
const auth = require("../middlewares/authMiddleware");

const router = express.Router();

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Protected admin routes
router.put("/change-password", auth, changePassword);
router.get("/profile", auth, getAdminProfile);
router.put("/profile", auth, updateAdminProfile);

module.exports = router;