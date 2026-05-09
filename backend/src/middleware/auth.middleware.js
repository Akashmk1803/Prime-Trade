const { verifyAccessToken } = require("../utils/jwt");
const User = require("../models/user.model");
const { sendError } = require("../utils/response");
const logger = require("../utils/logger");

/**
 * Protect routes — verify JWT and attach user to request
 */
const protect = async (req, res, next) => {
  try {
    // 1. Extract token from header or cookie
    let token;
    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return sendError(res, { statusCode: 401, message: "Access denied. No token provided." });
    }

    // 2. Verify token
    const decoded = verifyAccessToken(token);

    // 3. Check user still exists
    const user = await User.findById(decoded.id).select("+passwordChangedAt");
    if (!user) {
      return sendError(res, { statusCode: 401, message: "User belonging to this token no longer exists." });
    }

    // 4. Check user is active
    if (!user.isActive) {
      return sendError(res, { statusCode: 403, message: "Your account has been deactivated." });
    }

    // 5. Check if password changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return sendError(res, { statusCode: 401, message: "Password recently changed. Please log in again." });
    }

    // Grant access
    req.user = user;
    next();
  } catch (err) {
    logger.warn(`Auth middleware error: ${err.message}`);
    if (err.name === "JsonWebTokenError") {
      return sendError(res, { statusCode: 401, message: "Invalid token." });
    }
    if (err.name === "TokenExpiredError") {
      return sendError(res, { statusCode: 401, message: "Token expired. Please log in again." });
    }
    next(err);
  }
};

/**
 * Restrict access to specific roles
 * @param  {...string} roles - Allowed roles
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: 403,
        message: `Access denied. Required role: ${roles.join(" or ")}. Your role: ${req.user.role}`,
      });
    }
    next();
  };
};

/**
 * Optional auth — attach user if token present, else continue
 */
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (token) {
      const decoded = verifyAccessToken(token);
      req.user = await User.findById(decoded.id);
    }
  } catch (err) {
    // Silently fail — user just won't be attached
  }
  next();
};

module.exports = { protect, restrictTo, optionalAuth };
