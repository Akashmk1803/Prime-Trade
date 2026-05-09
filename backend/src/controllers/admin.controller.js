const User = require("../models/user.model");
const Task = require("../models/task.model");
const { sendSuccess, sendError, sendPaginated } = require("../utils/response");
const logger = require("../utils/logger");

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: Get all users (Admin only)
 */
exports.getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, isActive, search } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (search) filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(filter),
    ]);

    return sendPaginated(res, { data: users, page, limit, total, message: "Users retrieved" });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /admin/users/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Get single user by ID (Admin only)
 */
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, { statusCode: 404, message: "User not found" });
    return sendSuccess(res, { message: "User retrieved", data: { user } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /admin/users/{id}/role:
 *   patch:
 *     tags: [Admin]
 *     summary: Update user role (Admin only)
 */
exports.updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["user", "admin"].includes(role)) {
      return sendError(res, { statusCode: 400, message: "Invalid role" });
    }

    // Prevent self-demotion
    if (req.params.id === req.user._id.toString() && role !== "admin") {
      return sendError(res, { statusCode: 400, message: "Cannot change your own role" });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
    if (!user) return sendError(res, { statusCode: 404, message: "User not found" });

    logger.info(`Admin ${req.user.email} changed role of ${user.email} to ${role}`);

    return sendSuccess(res, { message: `User role updated to ${role}`, data: { user } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /admin/users/{id}/status:
 *   patch:
 *     tags: [Admin]
 *     summary: Activate/deactivate a user (Admin only)
 */
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, { statusCode: 404, message: "User not found" });

    if (req.params.id === req.user._id.toString()) {
      return sendError(res, { statusCode: 400, message: "Cannot deactivate your own account" });
    }

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {
      message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /admin/users/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete a user and their tasks (Admin only)
 */
exports.deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, { statusCode: 400, message: "Cannot delete your own account" });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return sendError(res, { statusCode: 404, message: "User not found" });

    // Cascade delete user's tasks
    await Task.deleteMany({ owner: req.params.id });

    logger.warn(`Admin ${req.user.email} deleted user ${user.email}`);

    return sendSuccess(res, { message: "User and associated tasks deleted" });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /admin/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Get platform-wide statistics (Admin only)
 */
exports.getPlatformStats = async (req, res, next) => {
  try {
    const [totalUsers, activeUsers, adminCount, totalTasks, tasksByStatus] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: "admin" }),
      Task.countDocuments(),
      Task.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    return sendSuccess(res, {
      message: "Platform statistics",
      data: {
        users: { total: totalUsers, active: activeUsers, admins: adminCount },
        tasks: {
          total: totalTasks,
          byStatus: tasksByStatus.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};
