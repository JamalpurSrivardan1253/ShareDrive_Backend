const Booking = require("../models/booking.model");
const Ride = require("../models/ride.model");
const User = require("../models/user.model");

// -------------------- CREATE BOOKING --------------------
const createBooking = async (req, res) => {
  try {
    const { rideId, seats = 1 } = req.body; // Default seats to 1 if not provided

    // Validate input
    if (!rideId) {
      return res.status(400).json({ msg: "Ride ID is required" });
    }

    if (!seats || seats < 1) {
      return res.status(400).json({ msg: "Number of seats must be at least 1" });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ msg: "Ride not found" });
    }

    console.log("Current available seats:", ride.availableSeats);
    console.log("Requested seats:", seats);

    // Ensure availableSeats is a valid number
    if (isNaN(ride.availableSeats) || ride.availableSeats < 0) {
      return res.status(400).json({ msg: "Invalid ride data - available seats" });
    }

    if (ride.availableSeats < seats) {
      return res.status(400).json({ msg: "Not enough available seats" });
    }

    // Check if user is trying to book their own ride
    if (ride.driver.toString() === req.user.id) {
      return res.status(400).json({ msg: "You cannot book your own ride" });
    }

    // Check if user already has a booking for this ride
    const existingBooking = await Booking.findOne({
      rider: req.user.id,
      ride: rideId
    });

    if (existingBooking) {
      return res.status(400).json({ msg: "You have already booked this ride" });
    }

    const booking = new Booking({
      rider: req.user.id,
      ride: rideId,
      seatsBooked: parseInt(seats)
    });

    await booking.save();

    // Update available seats
    const newAvailableSeats = ride.availableSeats - parseInt(seats);
    ride.availableSeats = newAvailableSeats;
    await ride.save();

    console.log("Updated available seats:", ride.availableSeats);

    const populatedBooking = await booking.populate([
      { path: "rider", select: "-password" },
      { path: "ride" }
    ]);

    res.status(201).json({ msg: "Booking successful", booking: populatedBooking });
  } catch (error) {
    console.error("CreateBooking error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- GET USER BOOKINGS --------------------
const getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ rider: req.user.id })
      .populate({
        path: "ride",
        populate: [
          { path: "driver", select: "-password" },
          { path: "startLocation" },
          { path: "endLocation" },
          { path: "intermediateStops" }
        ]
      });

    res.json(bookings);
  } catch (error) {
    console.error("GetUserBookings error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- GET RIDE BOOKINGS --------------------
const getRideBookings = async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await Ride.findById(rideId)
      .populate("driver", "-password")
      .populate("startLocation")
      .populate("endLocation")
      .populate("intermediateStops");
    
    if (!ride) return res.status(404).json({ msg: "Ride not found" });

    const bookings = await Booking.find({ ride: rideId }).populate("rider", "-password");

    res.json({ ride, bookings });
  } catch (error) {
    console.error("GetRideBookings error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- CANCEL BOOKING --------------------
const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ msg: "Booking not found" });

    if (booking.rider.toString() !== req.user.id) {
      return res.status(403).json({ msg: "You can only cancel your own bookings" });
    }

    const ride = await Ride.findById(booking.ride);
    ride.availableSeats += booking.seatsBooked;
    await ride.save();

    await booking.deleteOne();

    res.json({ msg: "Booking cancelled successfully" });
  } catch (error) {
    console.error("CancelBooking error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// -------------------- UPDATE BOOKING STATUS --------------------
const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;

    const booking = await Booking.findById(bookingId).populate("ride");
    if (!booking) return res.status(404).json({ msg: "Booking not found" });

    if (booking.ride.driver.toString() !== req.user.id) {
      return res.status(403).json({ msg: "Only the driver can update booking status" });
    }

    if (!["confirmed", "rejected", "completed"].includes(status)) {
      return res.status(400).json({ msg: "Invalid status value" });
    }

    booking.status = status;
    await booking.save();

    res.json({ msg: "Booking status updated", booking });
  } catch (error) {
    console.error("UpdateBookingStatus error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

module.exports = {
  createBooking,
  getUserBookings,
  getRideBookings,
  cancelBooking,
  updateBookingStatus
};