const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

const authMiddleware = async (req, res, next) => {
  // Get token from header
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ msg: "No token, authorization denied" });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user; // { id: userId, role: roleName }

    // Optional: Fetch full user if needed
    // const user = await User.findById(req.user.id).select("-password");
    // if (!user) return res.status(404).json({ msg: "User not found" });
    // req.user = user;

    next();
  } catch (err) {
    console.error("AuthMiddleware error:", err);
    res.status(401).json({ msg: "Token is not valid" });
  }
};

module.exports = authMiddleware;
