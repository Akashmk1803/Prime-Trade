const User = require("../models/user.model");
const { generateTokenPair, verifyRefreshToken } = require("../utils/jwt");
const { sendSuccess, sendError } = require("../utils/response");
const logger = require("../utils/logger");

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: "Alice Johnson" }
 *               email: { type: string, format: email, example: "alice@example.com" }
 *               password: { type: string, example: "SecurePass1" }
 *     responses:
 *       201:
 *         description: User registered successfully
 *       409:
 *         description: Email already exists
 *       422:
 *         description: Validation error
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check duplicate email
    const existing = await User.findOne({ email });
    if (existing) {
      return sendError(res, { statusCode: 409, message: "Email already registered" });
    }

    // Create user (role defaults to 'user' — admins must be assigned manually)
    const user = await User.create({ name, email, password });

    const { accessToken, refreshToken } = generateTokenPair(user);

    // Store hashed refresh token
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    logger.info(`New user registered: ${email}`);

    return sendSuccess(res, {
      statusCode: 201,
      message: "Registration successful",
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login with email and password
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: "alice@example.com" }
 *               password: { type: string, example: "SecurePass1" }
 *     responses:
 *       200:
 *         description: Login successful, returns JWT tokens
 *       401:
 *         description: Invalid credentials
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Get user with password
    const user = await User.findByEmail(email);
    if (!user || !(await user.comparePassword(password))) {
      return sendError(res, { statusCode: 401, message: "Invalid email or password" });
    }

    if (!user.isActive) {
      return sendError(res, { statusCode: 403, message: "Account deactivated. Contact support." });
    }

    const { accessToken, refreshToken } = generateTokenPair(user);

    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    logger.info(`User logged in: ${email}`);

    return sendSuccess(res, {
      message: "Login successful",
      data: { user, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token using refresh token
 *     security: []
 */
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return sendError(res, { statusCode: 400, message: "Refresh token required" });
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id).select("+refreshToken");

    if (!user || user.refreshToken !== refreshToken) {
      return sendError(res, { statusCode: 401, message: "Invalid refresh token" });
    }

    const tokens = generateTokenPair(user);
    user.refreshToken = tokens.refreshToken;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {
      message: "Tokens refreshed",
      data: tokens,
    });
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, { statusCode: 401, message: "Refresh token expired. Please log in again." });
    }
    next(err);
  }
};

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout (invalidate refresh token)
 */
exports.logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    return sendSuccess(res, { message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current authenticated user
 */
exports.getMe = async (req, res) => {
  return sendSuccess(res, { message: "User profile retrieved", data: { user: req.user } });
};

/**
 * @swagger
 * /auth/change-password:
 *   patch:
 *     tags: [Auth]
 *     summary: Change password for authenticated user
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.comparePassword(currentPassword))) {
      return sendError(res, { statusCode: 401, message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    const { accessToken, refreshToken } = generateTokenPair(user);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {
      message: "Password changed successfully",
      data: { accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};
