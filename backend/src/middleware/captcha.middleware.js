import jwt from "jsonwebtoken";
import config from "../config/config.js";
import { verifyCaptcha } from "../utils/captcha.js";

/**
 * Checks whether the incoming request carries a valid, verified JWT
 * (Authorization: Bearer <token> or accessToken cookie) and attaches `req.user`.
 */
export const tryAttachAuthenticatedUser = (req) => {
  if (req.user && req.user.id) return true;

  try {
    let token = null;
    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
    if (!token) {
      token = req.cookies?.accessToken;
    }
    if (!token || !config.JWT_SECRET) return false;

    const decoded = jwt.verify(token, config.JWT_SECRET);
    req.user = decoded;
    return true;
  } catch {
    return false;
  }
};

/**
 * Middleware that strictly verifies anti-bot CAPTCHA challenges before allowing
 * unauthenticated form submissions or login requests to proceed.
 */
export const requireCaptcha = (req, res, next) => {
  if (process.env.NODE_ENV === "test" && req.headers["x-test-bypass-captcha"] === "true") {
    return next();
  }

  const token = req.body?.captchaToken || req.headers["x-captcha-token"];
  const answer = req.body?.captchaAnswer || req.headers["x-captcha-answer"];

  if (!token || !answer) {
    return res.status(400).json({
      success: false,
      message: "Security verification is required. Please solve the CAPTCHA challenge before submitting.",
      code: "CAPTCHA_REQUIRED",
    });
  }

  const isValid = verifyCaptcha(token, answer);
  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: "Incorrect or expired CAPTCHA answer. Please refresh and try again.",
      code: "CAPTCHA_INVALID",
    });
  }

  return next();
};

/**
 * Requires CAPTCHA only for unauthenticated ("without login") submissions.
 * Logged-in authenticated users (valid JWT / admin session) skip CAPTCHA automatically.
 */
export const requirePublicCaptcha = (req, res, next) => {
  if (tryAttachAuthenticatedUser(req)) {
    return next();
  }
  return requireCaptcha(req, res, next);
};
