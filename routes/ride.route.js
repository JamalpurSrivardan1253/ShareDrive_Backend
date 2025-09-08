const express = require("express");
const router = express.Router();
const {
  createRide,
  getAllRides,
  getRideById,
  searchRides,
  updateRide,
  deleteRide,
getUserRides
} = require("../controllers/ride.controller");
const authMiddleware = require("../middleware/auth.middleware");

// -------------------- CREATE RIDE --------------------
router.post("/", authMiddleware, createRide);

// -------------------- GET ALL RIDES --------------------
router.get("/", getAllRides);

// -------------------- SEARCH RIDES --------------------
router.get("/search", searchRides);

// -------------------- GET RIDES CREATED BY LOGGED-IN USER --------------------
router.get("/my-rides", authMiddleware, getUserRides);

// -------------------- GET RIDE BY ID --------------------
router.get("/:id", getRideById);

// -------------------- UPDATE RIDE --------------------
router.put("/:id", authMiddleware, updateRide);

// -------------------- DELETE RIDE --------------------
router.delete("/:id", authMiddleware, deleteRide);



module.exports = router;