const Ride = require("../models/ride.model");
const User = require("../models/user.model");
const Location = require("../models/location.model");
const mongoose = require("mongoose");

const findOrCreateLocation = async (locationName) => {
  let location = await Location.findOne({ name: locationName });
  if (!location) {
    location = new Location({ name: locationName });
    await location.save();
  }
  return location._id;
};

// Helper function to validate and get location ID
const getLocationId = async (locationInput) => {
  // If input is null or undefined, return null
  if (!locationInput) {
    return null;
  }

  // Check if it's already a valid ObjectId
  if (mongoose.Types.ObjectId.isValid(locationInput)) {
    const location = await Location.findById(locationInput);
    if (location) {
      return locationInput; // Return the ObjectId as is
    }
    // If ObjectId is invalid (location not found), throw error
    throw new Error(`Location with ID ${locationInput} not found`);
  }
  
  // If it's a string (location name), find or create it
  if (typeof locationInput === 'string' && locationInput.trim()) {
    let location = await Location.findOne({ name: locationInput.trim() });
    if (!location) {
      location = new Location({ name: locationInput.trim() });
      await location.save();
    }
    return location._id;
  }

  // If input is neither valid ObjectId nor string, throw error
  throw new Error(`Invalid location input: ${locationInput}`);
};

// -------------------- CREATE RIDE --------------------
const createRide = async (req, res) => {
  try {
    const {
      startLocation,
      endLocation,
      intermediateStops,
      rideDate,
      rideTime,
      availableSeats,
      price,
      vehicleType,
      vehicleNumber
    } = req.body;

    // Validate required fields
    if (!startLocation || !endLocation) {
      return res.status(400).json({ msg: "Start location and end location are required" });
    }

    const user = await User.findById(req.user.id).populate("role");
    if (!user) return res.status(404).json({ msg: "User not found" });
    
    console.log("User role:", user.role.name);
    console.log("Received data:", { startLocation, endLocation, intermediateStops });

    if (user.role.name !== "Driver")
      return res.status(403).json({ msg: "Only drivers can create rides" });

    // Convert location inputs to ObjectIds (handles both ObjectIds and strings)
    const startLocationId = await getLocationId(startLocation);
    const endLocationId = await getLocationId(endLocation);
    
    // Convert intermediate stops to ObjectIds
    const intermediateStopIds = [];
    if (intermediateStops && Array.isArray(intermediateStops)) {
      for (const stopInput of intermediateStops) {
        if (stopInput) { // Only process non-empty stops
          const stopId = await getLocationId(stopInput);
          intermediateStopIds.push(stopId);
        }
      }
    }

    const ride = new Ride({
      driver: req.user.id,
      startLocation: startLocationId,
      endLocation: endLocationId,
      intermediateStops: intermediateStopIds,
      rideDate,
      rideTime,
      availableSeats,
      price,
      vehicleType,
      vehicleNumber
    });

    await ride.save();

    const populatedRide = await ride.populate([
      { path: "driver", select: "-password" },
      { path: "startLocation" },
      { path: "endLocation" },
      { path: "intermediateStops" }
    ]);

    res.status(201).json({ msg: "Ride created successfully", ride: populatedRide });
  } catch (error) {
    console.error("CreateRide error:", error);
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// -------------------- GET ALL RIDES --------------------
const getAllRides = async (req, res) => {
  try {
    const rides = await Ride.find()
      .populate("driver", "-password")
      .populate("startLocation")
      .populate("endLocation")
      .populate("intermediateStops")
      .sort({ rideDate: 1, rideTime: 1 });
    res.json(rides);
  } catch (error) {
    console.error("GetAllRides error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- GET RIDE BY ID --------------------
const getRideById = async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate("driver", "-password")
      .populate("startLocation")
      .populate("endLocation")
      .populate("intermediateStops");

    if (!ride) return res.status(404).json({ msg: "Ride not found" });
    res.json(ride);
  } catch (error) {
    console.error("GetRideById error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- SEARCH RIDES --------------------
const searchRides = async (req, res) => {
  try {
    const { startLocation, endLocation, stop, rideDate, rideTime } = req.query;

    let query = {};
    
    // Convert location names to ObjectIds for searching
    if (startLocation) {
      const startLoc = await Location.findOne({ name: startLocation });
      if (startLoc) query.startLocation = startLoc._id;
    }
    
    if (endLocation) {
      const endLoc = await Location.findOne({ name: endLocation });
      if (endLoc) query.endLocation = endLoc._id;
    }
    
    if (stop) {
      const stopLoc = await Location.findOne({ name: stop });
      if (stopLoc) query.intermediateStops = stopLoc._id;
    }
    
    if (rideDate) {
      query.rideDate = new Date(rideDate);
    }
    
    if (rideTime) {
      query.rideTime = rideTime;
    }

    const rides = await Ride.find(query)
      .populate("driver", "-password")
      .populate("startLocation")
      .populate("endLocation")
      .populate("intermediateStops")
      .sort({ rideDate: 1, rideTime: 1 });

    res.json(rides);
  } catch (error) {
    console.error("SearchRides error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- UPDATE RIDE --------------------
const updateRide = async (req, res) => {
  try {
    const rideId = req.params.id;
    const userId = req.user.id;
    const updates = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) return res.status(404).json({ msg: "Ride not found" });

    if (ride.driver.toString() !== userId) {
      return res.status(403).json({ msg: "You can only update your own rides" });
    }

    // Convert location updates to ObjectIds if they're strings
    if (updates.startLocation && typeof updates.startLocation === 'string') {
      updates.startLocation = await findOrCreateLocation(updates.startLocation);
    }
    
    if (updates.endLocation && typeof updates.endLocation === 'string') {
      updates.endLocation = await findOrCreateLocation(updates.endLocation);
    }
    
    if (updates.intermediateStops && Array.isArray(updates.intermediateStops)) {
      const stopIds = [];
      for (const stopName of updates.intermediateStops) {
        if (typeof stopName === 'string') {
          const stopId = await findOrCreateLocation(stopName);
          stopIds.push(stopId);
        } else {
          stopIds.push(stopName);
        }
      }
      updates.intermediateStops = stopIds;
    }

    const allowedFields = [
      "startLocation",
      "endLocation",
      "intermediateStops",
      "rideDate",
      "rideTime",
      "availableSeats",
      "price",
      "vehicleType",
      "vehicleNumber"
    ];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        ride[field] = updates[field];
      }
    });

    await ride.save();

    const populatedRide = await ride.populate([
      { path: "driver", select: "-password" },
      { path: "startLocation" },
      { path: "endLocation" },
      { path: "intermediateStops" }
    ]);

    res.json({ msg: "Ride updated successfully", ride: populatedRide });
  } catch (error) {
    console.error("UpdateRide error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- DELETE RIDE --------------------
const deleteRide = async (req, res) => {
  try {
    const rideId = req.params.id;
    const userId = req.user.id;

    const ride = await Ride.findById(rideId);
    if (!ride) return res.status(404).json({ msg: "Ride not found" });

    if (ride.driver.toString() !== userId) {
      return res.status(403).json({ msg: "You can only delete your own rides" });
    }

    await ride.deleteOne();
    res.json({ msg: "Ride deleted successfully" });
  } catch (error) {
    console.error("DeleteRide error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- GET USER'S RIDES (DRIVER'S RIDES) --------------------
const getUserRides = async (req, res) => {
  try {
    const userId = req.user.id;

    const rides = await Ride.find({ driver: userId })
      .populate("driver", "-password")
      .populate("startLocation")
      .populate("endLocation")
      .populate("intermediateStops")
      .sort({ rideDate: 1, rideTime: 1 });

    res.json(rides);
  } catch (error) {
    console.error("GetUserRides error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

module.exports = {
  createRide,
  getAllRides,
  getRideById,
  getUserRides,
  searchRides,
  updateRide,
  deleteRide
};