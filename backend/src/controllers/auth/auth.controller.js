import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { generateOTP } from "../../utils/OTPGenerator.js";
import { Auth } from "../../models/auth/auth.models.js";
import tokenGenerate from "../../utils/tokenGeneration.js";
import config from "../../config/config.js";

import { recordLogin } from "../login-history/login-history.controller.js";
import { recordActivity } from "../../utils/activityLogger.js";
import crypto from "crypto";
import { hasOwn } from "../../utils/requestValues.js";
import { revalidateFrontend } from "../../utils/revalidateFrontend.js";
import { sendPasswordResetEmail } from "../../services/email/emailService.js";
import { isResendReady } from "../../services/email/resendClient.js";

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const ALLOWED_ADMIN_RESET_HOSTS = new Set(["admin.kraviona.com", "superadmin.kraviona.com"]);
const ALLOWED_PUBLIC_RESET_HOSTS = new Set(["www.kraviona.com", "kraviona.com"]);
const ALLOWED_LOCAL_RESET_HOSTS = new Set(["localhost", "127.0.0.1"]);

const escapeRegexValue = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveAdminResetUrl = (req, rawToken) => {
  const encodedToken = encodeURIComponent(rawToken);
  const candidates = [];

  if (req?.headers?.origin) {
    try {
      const originUrl = new URL(String(req.headers.origin));
      candidates.push({ host: originUrl.host, protocol: originUrl.protocol.replace(":", "") });
    } catch {
      // Ignore malformed Origin header.
    }
  }

  const forwardedHost = req?.headers?.["x-forwarded-host"] || req?.headers?.host || "";
  if (forwardedHost) {
    const firstHost = String(forwardedHost).split(",")[0].trim();
    const protoHeader = String(req?.headers?.["x-forwarded-proto"] || "").split(",")[0].trim();
    candidates.push({ host: firstHost, protocol: protoHeader || "http" });
  }

  for (const candidate of candidates) {
    const rawHost = String(candidate.host || "").trim().toLowerCase();
    if (!rawHost) continue;
    const hostname = rawHost.split(":")[0];

    if (ALLOWED_ADMIN_RESET_HOSTS.has(hostname)) {
      return `https://${hostname}/reset-password?token=${encodedToken}`;
    }
    if (ALLOWED_PUBLIC_RESET_HOSTS.has(hostname)) {
      return `https://www.kraviona.com/admin/reset-password?token=${encodedToken}`;
    }
    if (ALLOWED_LOCAL_RESET_HOSTS.has(hostname)) {
      const proto = candidate.protocol === "https" ? "https" : "http";
      return `${proto}://${rawHost}/admin/reset-password?token=${encodedToken}`;
    }
  }

  const fallbackBase = String(config.ADMIN_BASE_URL || "https://admin.kraviona.com").replace(/\/+$/, "");
  return `${fallbackBase}/reset-password?token=${encodedToken}`;
};

const ADMIN_PANEL_ROLES = ["admin"];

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


    // ==========================================
    // Create User
    // ==========================================
    const user = new Auth({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      username: username.trim(),
      phone: phone.trim(),
      password: hashedPassword,

      role: "user",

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
    revalidateFrontend({
      paths: ["/team", "/about", "/authors/amar-kumar", "/blog", "/news"],
      tags: ["team", "posts"],
    }).catch(() => {});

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

export const forgotPassword = async (req, res) => {
  try {
    const identifier = String(req.body?.identifier || req.body?.email || "").trim();
    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: "Email address or username is required.",
      });
    }

    if (!isResendReady()) {
      return res.status(503).json({
        success: false,
        message: "Password reset email service is not configured on the server.",
      });
    }

    const genericResponse = {
      success: true,
      message:
        "If an active admin account matches that email or username, a password reset link has been sent.",
    };

    const user = await Auth.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: { $regex: `^${escapeRegexValue(identifier)}$`, $options: "i" } },
      ],
      role: { $in: ADMIN_PANEL_ROLES },
      isActive: true,
      isVerified: true,
    });

    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    user.passwordResetToken = tokenHash;
    user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save({ validateBeforeSave: false });

    const resetUrl = resolveAdminResetUrl(req, rawToken);

    try {
      await sendPasswordResetEmail({
        to: user.email,
        recipientName: user.name || user.username || "Admin",
        resetUrl,
        expiresInMinutes: 15,
        adminUser: user,
      });
    } catch (mailError) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false }).catch(() => {});
      console.error("[FORGOT_PASSWORD_EMAIL_ERROR]", mailError?.message || mailError);
      return res.status(502).json({
        success: false,
        message: "Unable to send password reset email right now. Please try again later.",
      });
    }

    await recordActivity(req, {
      userID: user._id,
      module: "security",
      action: "password_reset_requested",
      resourceId: user._id,
      resourceName: user.email,
    });

    return res.status(200).json(genericResponse);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to process password reset request.",
    });
  }
};

export const verifyResetToken = async (req, res) => {
  try {
    const token = String(req.query?.token || "").trim();
    if (!token || token.length < 32) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: "Reset link is invalid or malformed.",
      });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await Auth.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
      role: { $in: ADMIN_PANEL_ROLES },
      isActive: true,
      isVerified: true,
    }).select("_id");

    if (!user) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: "Reset link is invalid or has expired.",
      });
    }

    return res.status(200).json({
      success: true,
      valid: true,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      valid: false,
      message: error.message || "Unable to verify reset link.",
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const token = String(req.body?.token || "").trim();
    const password = String(req.body?.password || "");
    const confirmPassword = req.body?.confirmPassword;

    if (!token || token.length < 32) {
      return res.status(400).json({
        success: false,
        message: "Reset token is missing or invalid.",
      });
    }

    if (confirmPassword !== undefined && String(confirmPassword) !== password) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    if (!PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be 8+ characters with uppercase, lowercase, number and special character.",
      });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await Auth.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
      role: { $in: ADMIN_PANEL_ROLES },
      isActive: true,
      isVerified: true,
    }).select("+password +passwordResetToken +passwordResetExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired. Please request a new one.",
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save({ validateBeforeSave: false });

    clearAuthCookies(res);

    await recordActivity(req, {
      userID: user._id,
      module: "security",
      action: "password_reset_completed",
      resourceId: user._id,
      resourceName: user.email,
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please sign in with your new password.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to reset password.",
    });
  }
};
