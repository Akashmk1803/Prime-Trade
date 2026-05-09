const Task = require("../models/task.model");
const { sendSuccess, sendError, sendPaginated } = require("../utils/response");
const mongoose = require("mongoose");

/**
 * @swagger
 * /tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: Get all tasks for current user (paginated)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [todo, in_progress, done] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [low, medium, high] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of tasks
 */
exports.getTasks = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, priority, search, sortBy = "createdAt", order = "desc" } = req.query;

    // Build filter — admins see all, users see only theirs
    const filter = req.user.role === "admin" ? {} : { owner: req.user._id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) filter.$text = { $search: search };

    const sortOrder = order === "asc" ? 1 : -1;
    const allowedSort = ["createdAt", "dueDate", "priority", "status", "title"];
    const sortField = allowedSort.includes(sortBy) ? sortBy : "createdAt";

    const skip = (page - 1) * limit;

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate("owner", "name email")
        .populate("assignedTo", "name email")
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(parseInt(limit)),
      Task.countDocuments(filter),
    ]);

    return sendPaginated(res, { data: tasks, page, limit, total, message: "Tasks retrieved" });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get a single task by ID
 */
exports.getTask = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.owner = req.user._id;

    const task = await Task.findOne(filter)
      .populate("owner", "name email")
      .populate("assignedTo", "name email");

    if (!task) {
      return sendError(res, { statusCode: 404, message: "Task not found" });
    }

    return sendSuccess(res, { message: "Task retrieved", data: { task } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /tasks:
 *   post:
 *     tags: [Tasks]
 *     summary: Create a new task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               status: { type: string }
 *               priority: { type: string }
 *               dueDate: { type: string, format: date-time }
 *               tags: { type: array, items: { type: string } }
 */
exports.createTask = async (req, res, next) => {
  try {
    const task = await Task.create({
      ...req.body,
      owner: req.user._id,
    });

    const populated = await task.populate("owner", "name email");

    return sendSuccess(res, {
      statusCode: 201,
      message: "Task created successfully",
      data: { task: populated },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /tasks/{id}:
 *   put:
 *     tags: [Tasks]
 *     summary: Update a task
 */
exports.updateTask = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.owner = req.user._id;

    // Prevent changing owner
    delete req.body.owner;

    const task = await Task.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("owner", "name email")
      .populate("assignedTo", "name email");

    if (!task) {
      return sendError(res, { statusCode: 404, message: "Task not found or not authorized" });
    }

    return sendSuccess(res, { message: "Task updated successfully", data: { task } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /tasks/{id}:
 *   delete:
 *     tags: [Tasks]
 *     summary: Delete a task
 */
exports.deleteTask = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.owner = req.user._id;

    const task = await Task.findOneAndDelete(filter);

    if (!task) {
      return sendError(res, { statusCode: 404, message: "Task not found or not authorized" });
    }

    return sendSuccess(res, { message: "Task deleted successfully" });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /tasks/stats:
 *   get:
 *     tags: [Tasks]
 *     summary: Get task statistics for current user
 */
exports.getTaskStats = async (req, res, next) => {
  try {
    const userId = req.user.role === "admin" ? null : req.user._id;

    const matchStage = userId ? { owner: new mongoose.Types.ObjectId(userId) } : {};

    const stats = await Task.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          todo: { $sum: { $cond: [{ $eq: ["$status", "todo"] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } },
          done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
          highPriority: { $sum: { $cond: [{ $eq: ["$priority", "high"] }, 1, 0] } },
        },
      },
    ]);

    return sendSuccess(res, {
      message: "Task statistics retrieved",
      data: { stats: stats[0] || { total: 0, todo: 0, inProgress: 0, done: 0, highPriority: 0 } },
    });
  } catch (err) {
    next(err);
  }
};
