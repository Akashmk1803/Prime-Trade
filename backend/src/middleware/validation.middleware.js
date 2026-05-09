const { body, param, query, validationResult } = require("express-validator");
const { sendError } = require("../utils/response");

/**
 * Run validation and return errors if any
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return sendError(res, { statusCode: 422, message: "Validation failed", errors: messages });
  }
  next();
};

// ─── Auth Validators ───────────────────────────────────────────────────────────
const registerValidator = [
  body("name")
    .trim()
    .notEmpty().withMessage("Name is required")
    .isLength({ min: 2, max: 100 }).withMessage("Name must be 2–100 characters")
    .escape(),

  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Must be a valid email")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage(
      "Password must contain at least one uppercase, one lowercase, and one number"
    ),

  body("role")
    .optional()
    .isIn(["user", "admin"]).withMessage("Role must be user or admin"),

  validate,
];

const loginValidator = [
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Must be a valid email")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required"),

  validate,
];

const changePasswordValidator = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  body("newPassword")
    .isLength({ min: 8 }).withMessage("New password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage(
      "Password must contain uppercase, lowercase, and number"
    ),
  validate,
];

// ─── Task Validators ───────────────────────────────────────────────────────────
const createTaskValidator = [
  body("title")
    .trim()
    .notEmpty().withMessage("Title is required")
    .isLength({ min: 3, max: 200 }).withMessage("Title must be 3–200 characters")
    .escape(),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage("Description cannot exceed 2000 characters")
    .escape(),

  body("status")
    .optional()
    .isIn(["todo", "in_progress", "done"]).withMessage("Status must be todo, in_progress, or done"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high"]).withMessage("Priority must be low, medium, or high"),

  body("dueDate")
    .optional()
    .isISO8601().withMessage("Due date must be a valid ISO 8601 date")
    .toDate(),

  body("tags")
    .optional()
    .isArray().withMessage("Tags must be an array")
    .custom((tags) => tags.length <= 10).withMessage("Cannot have more than 10 tags"),

  validate,
];

const updateTaskValidator = [
  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 }).withMessage("Title must be 3–200 characters")
    .escape(),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 }).escape(),

  body("status")
    .optional()
    .isIn(["todo", "in_progress", "done"]).withMessage("Invalid status"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high"]).withMessage("Invalid priority"),

  body("dueDate")
    .optional()
    .isISO8601().toDate(),

  validate,
];

// ─── Param Validators ──────────────────────────────────────────────────────────
const mongoIdValidator = [
  param("id").isMongoId().withMessage("Invalid ID format"),
  validate,
];

// ─── Pagination Validators ─────────────────────────────────────────────────────
const paginationValidator = [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer").toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be 1–100").toInt(),
  validate,
];

module.exports = {
  validate,
  registerValidator,
  loginValidator,
  changePasswordValidator,
  createTaskValidator,
  updateTaskValidator,
  mongoIdValidator,
  paginationValidator,
};
