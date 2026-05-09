const express = require("express");
const router = express.Router();
const authController = require("../../controllers/auth.controller");
const { protect } = require("../../middleware/auth.middleware");
const {
  registerValidator,
  loginValidator,
  changePasswordValidator,
} = require("../../middleware/validation.middleware");

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

// Public routes
router.post("/register", registerValidator, authController.register);
router.post("/login", loginValidator, authController.login);
router.post("/refresh", authController.refreshToken);

// Protected routes
router.use(protect);
router.post("/logout", authController.logout);
router.get("/me", authController.getMe);
router.patch("/change-password", changePasswordValidator, authController.changePassword);

module.exports = router;
