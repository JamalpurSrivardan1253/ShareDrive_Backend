const express = require("express");
const {
  getAllLocations,
  getLocationById,
  searchLocations
} = require("../controllers/locationcontroller");

const router = express.Router();

// Public routes (no auth required)
router.get("/", getAllLocations);
router.get("/search", searchLocations);
router.get("/:id", getLocationById);

module.exports = router;