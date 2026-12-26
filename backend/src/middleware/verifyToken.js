import { Auth } from "../models/auth/auth.models.js";
import jwt from "jsonwebtoken";
import config from "../config/config.js";

const authenticate = (selfService) => async (req, res, next) => {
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
    if ((!selfService && decoded.role !== "admin") || !await Auth.exists({ _id: decoded.id, role: decoded.role, isActive: true })) {
      return res.status(403).json({ success: false, message: "Active admin required" });
    }
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or Expired Token" });
  }
};

export const verifyAccount = authenticate(true);
export default authenticate(false);
