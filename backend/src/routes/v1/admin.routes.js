const express = require("express");
const router = express.Router();
const adminController = require("../../controllers/admin.controller");
const { protect, restrictTo } = require("../../middleware/auth.middleware");
const { mongoIdValidator, paginationValidator } = require("../../middleware/validation.middleware");

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin-only management endpoints
 */

// All admin routes require authentication + admin role
router.use(protect, restrictTo("admin"));

router.get("/stats", adminController.getPlatformStats);
router.get("/users", paginationValidator, adminController.getAllUsers);
router.get("/users/:id", mongoIdValidator, adminController.getUser);
router.patch("/users/:id/role", mongoIdValidator, adminController.updateUserRole);
router.patch("/users/:id/status", mongoIdValidator, adminController.toggleUserStatus);
router.delete("/users/:id", mongoIdValidator, adminController.deleteUser);

module.exports = router;
