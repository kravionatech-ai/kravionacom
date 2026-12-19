import { Auth } from "../models/auth/auth.models.js";
import jwt from "jsonwebtoken";
import config from "../config/config.js";

const verifyToken = async (req, res, next) => {
  try {
    let token = null;

    // Bearer token (MCP server ke liye)
    const authHeader = req.headers["authorization"];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    // Cookie (frontend ke liye)
    if (!token) {
      token = req.cookies?.accessToken;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);
    if (decoded.role !== "admin" || !await Auth.exists({ _id: decoded.id, role: "admin", isActive: true })) {
      return res.status(403).json({ success: false, message: "Active admin required" });
    }
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or Expired Token" });
  }
};

export default verifyToken;