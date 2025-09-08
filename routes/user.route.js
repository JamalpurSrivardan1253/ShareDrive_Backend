const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const authMiddleware = require("../middleware/auth.middleware");

// Get logged-in user profile
router.get("/me", authMiddleware, userController.getUserProfile);

// Update profile
router.put("/me", authMiddleware, userController.updateUserProfile);

// Optional: Get all users (for testing/debug)
router.get("/", authMiddleware, userController.getAllUsers);

module.exports = router;
