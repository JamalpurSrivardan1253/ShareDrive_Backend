const User = require("../models/user.model");
const Role = require("../models/role.model");
const bcrypt = require("bcryptjs");

// @desc    Get all users (optional, mostly for debugging/testing)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().populate("role").select("-password");
    res.json(users);
  } catch (error) {
    console.error("GetAllUsers error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// @desc    Get logged-in user info
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("role").select("-password");
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (error) {
    console.error("GetUserProfile error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

// @desc    Update user profile
exports.updateUserProfile = async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "User not found" });

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    await user.save();

    // Exclude password before sending response
    const { password: _, ...userWithoutPassword } = user.toObject();

    res.json({ msg: "Profile updated successfully", user: userWithoutPassword });
  } catch (error) {
    console.error("UpdateUserProfile error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

