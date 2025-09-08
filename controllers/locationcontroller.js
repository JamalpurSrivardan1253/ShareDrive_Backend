const Location = require("../models/location.model");

// -------------------- GET ALL LOCATIONS --------------------
const getAllLocations = async (req, res) => {
  try {
    const locations = await Location.find().sort({ name: 1 });
    res.json(locations);
  } catch (error) {
    console.error("GetAllLocations error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- GET LOCATION BY ID --------------------
const getLocationById = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id);
    
    if (!location) {
      return res.status(404).json({ msg: "Location not found" });
    }

    res.json(location);
  } catch (error) {
    console.error("GetLocationById error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- SEARCH LOCATIONS --------------------
const searchLocations = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ msg: "Search query is required" });
    }

    const locations = await Location.find({
      name: { $regex: query, $options: "i" } // Case-insensitive search
    }).sort({ name: 1 });

    res.json(locations);
  } catch (error) {
    console.error("SearchLocations error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

module.exports = {
  getAllLocations,
  getLocationById,
  searchLocations
};