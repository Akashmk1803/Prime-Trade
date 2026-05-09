const express = require("express");
const router = express.Router();
const taskController = require("../../controllers/task.controller");
const { protect } = require("../../middleware/auth.middleware");
const {
  createTaskValidator,
  updateTaskValidator,
  mongoIdValidator,
  paginationValidator,
} = require("../../middleware/validation.middleware");

/**
 * @swagger
 * tags:
 *   name: Tasks
 *   description: Task management endpoints
 */

// All task routes require authentication
router.use(protect);

router.get("/stats", taskController.getTaskStats);
router.get("/", paginationValidator, taskController.getTasks);
router.post("/", createTaskValidator, taskController.createTask);

router.get("/:id", mongoIdValidator, taskController.getTask);
router.put("/:id", mongoIdValidator, updateTaskValidator, taskController.updateTask);
router.patch("/:id", mongoIdValidator, updateTaskValidator, taskController.updateTask);
router.delete("/:id", mongoIdValidator, taskController.deleteTask);

module.exports = router;
