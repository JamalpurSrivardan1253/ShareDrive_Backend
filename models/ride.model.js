const mongoose = require("mongoose");

const rideSchema = new mongoose.Schema(
  {
    driver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    startLocation: { type: mongoose.Schema.Types.ObjectId, ref: "Location", required: true },
    endLocation: { type: mongoose.Schema.Types.ObjectId, ref: "Location", required: true },
    intermediateStops: [{ type: mongoose.Schema.Types.ObjectId, ref: "Location" }],
    vehicleType: { type: String, required: true },
    vehicleNumber: { type: String, required: true },
    rideDate: { type: Date, required: true },
    rideTime: { type: String, required: true },
    availableSeats: { 
      type: Number, 
      required: true,
      min: [0, 'Available seats cannot be negative'],
      validate: {
        validator: function(v) {
          return !isNaN(v) && Number.isInteger(v);
        },
        message: 'Available seats must be a valid integer'
      }
    },
    price: { 
      type: Number, 
      required: true,
      min: [0, 'Price cannot be negative']
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ride", rideSchema);