import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { generateOTP } from "../../utils/OTPGenerator.js";
import { Auth } from "../../models/auth/auth.models.js";
import tokenGenerate from "../../utils/tokenGeneration.js";
import config from "../../config/config.js";
import cookieParser  from "cookie-parser";
import { recordLogin } from "../login-history/login-history.controller.js";
import { recordActivity } from "../../utils/activityLogger.js";
import { hasOwn } from "../../utils/requestValues.js";

const ADMIN_PANEL_ROLES = ["super_admin", "admin", "editor"];

const parseDurationToMs = (value, fallbackMs) => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value * 1000;
  }
  const str = String(value || "").trim().toLowerCase();
  const match = str.match(/^(\d+)\s*(ms|s|m|h|d)$/);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] || 1000);
};

const getAuthCookieBaseOptions = () => {
  const isProd = config.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
};

const issueAndSetAuthTokens = (res, user) => {
  const token = tokenGenerate({
    id: user._id,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    isActive: user.isActive,
    accessSecret: config.JWT_SECRET,
    refreshSecret: config.JWT_REFRESH_SECRET,
    accessExpiresIn: config.JWT_EXPIRES_IN,
    refreshExpiresIn: config.JWT_REFRESH_EXPIRES_IN,
  });

  const baseOptions = getAuthCookieBaseOptions();
  const accessMaxAge = parseDurationToMs(config.JWT_EXPIRES_IN, 15 * 60 * 1000);
  const refreshMaxAge = parseDurationToMs(
    config.JWT_REFRESH_EXPIRES_IN,
    7 * 24 * 60 * 60 * 1000
  );

  res.cookie("accessToken", token.accessToken, {
    ...baseOptions,
    maxAge: accessMaxAge,
  });

  res.cookie("refreshToken", token.refreshToken, {
    ...baseOptions,
    maxAge: refreshMaxAge,
  });

  return token;
};

const clearAuthCookies = (res) => {
  const baseOptions = getAuthCookieBaseOptions();
  res.clearCookie("accessToken", baseOptions);
  res.clearCookie("refreshToken", baseOptions);
};

export const createAccount = async (req, res) => {
  try {
    const {
      name,
      email,
      username,
      phone,
      password,
      role,
    } = req.body;

    // ==========================================
    // Required Fields Validation
    // ==========================================
    const requiredFields = {
      name,
      email,
      username,
      phone,
      password,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (!value || String(value).trim() === "") {
        return res.status(400).json({
          success: false,
          message: `${field} is required`,
        });
      }
    }

    // ==========================================
    // Password Validation
    // ==========================================
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain uppercase, lowercase, number and special character",
      });
    }

    // ==========================================
    // Duplicate Check
    // ==========================================
    const existingUser = await Auth.findOne({
      $or: [
        { email: email.trim().toLowerCase() },
        { username: username.trim() },
        { phone: phone.trim() },
      ],
    });

    if (existingUser) {
      if (existingUser.email === email.trim().toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: "Email already exists",
        });
      }

      if (existingUser.username === username.trim()) {
        return res.status(409).json({
          success: false,
          message: "Username already exists",
        });
      }

      if (existingUser.phone === phone.trim()) {
        return res.status(409).json({
          success: false,
          message: "Phone number already exists",
        });
      }
    }

    // ==========================================
    // Hash Password
    // ==========================================
    const hashedPassword = await bcrypt.hash(password, 12);

    // ==========================================
    // Generate & Hash OTP
    // ==========================================
    const otp = generateOTP().toString();

    const hashOTP = await bcrypt.hash(otp, 10);

    const otpExpiry = new Date(
      Date.now() + 10 * 60 * 1000
    );

    // Remove in production
    console.log("Email OTP:", otp);

    // ==========================================
    // Create User
    // ==========================================
    const user = new Auth({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      username: username.trim(),
      phone: phone.trim(),
      password: hashedPassword,

      role: role || "user",

      isActive: true,
      isVerified: false,

      verification: {
        emailOtp: hashOTP,
        emailOtpExpires: otpExpiry,
        phoneOtp: hashOTP,
        phoneOtpExpires: otpExpiry,
      },
    });

    await user.save();

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        isVerified: user.isVerified,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });

  } catch (error) {
    console.error(error);

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map(
        (err) => err.message
      );

      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];

      return res.status(409).json({
        success: false,
        message: `${field} already exists`,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};


// login account 
export const loginAccountWithPassword = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    // ==============================
    // Validation
    // ==============================
    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Identifier and password are required",
      });
    }

    // ==============================
    // Find User
    // ==============================
    const user = await Auth.findOne({
      $or: [
        { email: identifier.trim().toLowerCase() },
        { username: identifier.trim() },
        { phone: identifier.trim() },
      ],
    }).select(
      "_id email username phone password role avatar isActive isVerified"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // ==============================
    // Account Status Checks
    // ==============================
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is inactive",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Account is not verified",
      });
    }

    // ==============================
    // Password Check
    // ==============================
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (!ADMIN_PANEL_ROLES.includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "This account is not authorized to access the admin panel.",
      });
    }

    user.lastLoginAt = new Date();
    await user.save();
    // Login auditing must never prevent a valid user from accessing their account.
    await recordLogin(user, req).catch((auditError) =>
      console.error("Unable to record login history:", auditError.message),
    );
    await recordActivity(req, { userID: user._id, module: "security", action: "login", resourceName: "Admin panel" });

    // ==============================
    // Generate & Set Auth Cookies
    // ==============================
    issueAndSetAuthTokens(res, user);

    // ==============================
    // Response
    // ==============================
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        id: user._id,
        email: user.email,
        username: user.username,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        isVerified: user.isVerified,
        isActive: user.isActive,
      },
    });

  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.message || "Internal Server Error",
    });
  }
};


// Refresh access token using refreshToken cookie or header/body fallback
export const refreshAccessToken = async (req, res) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken ||
      req.body?.refreshToken ||
      req.headers["x-refresh-token"];

    if (!incomingRefreshToken) {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        message: "Refresh token is missing",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(incomingRefreshToken, config.JWT_REFRESH_SECRET);
    } catch {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        message: "Refresh token is invalid or expired",
      });
    }

    const user = await Auth.findById(decoded.id).select(
      "_id name email username phone role avatar isActive isVerified"
    );

    if (!user || !user.isActive || !user.isVerified) {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        message: "Account session is no longer valid",
      });
    }

    if (!ADMIN_PANEL_ROLES.includes(user.role)) {
      clearAuthCookies(res);
      return res.status(403).json({
        success: false,
        message: "This account is not authorized to access the admin panel.",
      });
    }

    issueAndSetAuthTokens(res, user);

    return res.status(200).json({
      success: true,
      message: "Session refreshed",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        isVerified: user.isVerified,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to refresh session",
    });
  }
};

// get me
export const getMe = async (req, res) => {
try {
    const user = req.user;
    if(!user) return res.status(401).json({message:"Unauthorized",success:false})
    // is User exits
    const isUser = await Auth.findById(user.id).select("-password");
    if(!isUser) return res.status(404).json({message:"User not found",success:false})
    if (!ADMIN_PANEL_ROLES.includes(isUser.role)) {
      return res.status(403).json({
        message: "This account is not authorized to access the admin panel.",
        success: false,
      });
    }
return res.status(200).json({message:"User found",success:true,data:isUser})
    

  
} catch (error) {
  return res.status(500).json({message:error.message,success:false})

}
};

export const updateMyAccount = async (req, res) => {
  try {
    const sessionUser = req.user;
    if (!sessionUser?.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const user = await Auth.findById(sessionUser.id);
    if (!user || !ADMIN_PANEL_ROLES.includes(user.role)) {
      return res.status(403).json({ success: false, message: "You are not authorized to update this account." });
    }

    const clean = (value) => String(value || "").trim();
    const editable = ["name", "email", "username", "phone", "avatar"];
    for (const field of editable) {
      if (req.body[field] !== undefined) {
        user[field] = field === "email" ? clean(req.body[field]).toLowerCase() : clean(req.body[field]);
      }
    }

    if (req.body.profile !== undefined) {
      const profileInput = req.body.profile || {};
      const profile = user.profile?.toObject?.() || user.profile || {};
      if (hasOwn(profileInput, "bio")) profile.bio = clean(profileInput.bio);
      if (hasOwn(profileInput, "jobTitle")) profile.jobTitle = clean(profileInput.jobTitle);
      user.profile = profile;
    }

    if (req.body.preferences !== undefined) {
      user.preferences = {
        ...(user.preferences?.toObject?.() || user.preferences || {}),
        ...(req.body.preferences || {}),
      };
    }

    if (req.body.password) {
      const password = String(req.body.password);
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(password)) {
        return res.status(400).json({ success: false, message: "Password must be 8+ characters with uppercase, lowercase, number and special character." });
      }
      user.password = await bcrypt.hash(password, 12);
    }

    await user.save();
    await recordActivity(req, {
      userID: user._id,
      module: "profile",
      action: "updated",
      resourceId: user._id,
      resourceName: user.name,
      after: { name: user.name, email: user.email, username: user.username },
    });

    const safeUser = user.toObject();
    delete safeUser.password;
    return res.status(200).json({ success: true, message: "Account updated successfully.", data: safeUser });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || "field";
      return res.status(409).json({ success: false, message: `${field} already exists.` });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: Object.values(error.errors)[0]?.message || "Please check your account details." });
    }
    return res.status(500).json({ success: false, message: error.message || "Unable to update account." });
  }
};


export const logoutUser = async (req, res) => {
    try {
        if (req.user?.id || req.user?._id) {
          await recordActivity(req, { userID: req.user.id || req.user._id, module: "security", action: "logout", resourceName: "Admin panel" });
        }
        clearAuthCookies(res);

        return res.status(200).json({
            message: "Logged out successfully",
            success: true,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false });
    }
};
