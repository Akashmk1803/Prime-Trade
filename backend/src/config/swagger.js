const swaggerJsDoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "PrimeTrade API",
      version: "1.0.0",
      description: "Scalable REST API with JWT Authentication & Role-Based Access Control",
      contact: { name: "API Support", email: "support@primetrade.ai" },
    },
    servers: [
      { url: "http://localhost:5000/api/v1", description: "Development Server" },
      { url: "https://api.primetrade.ai/api/v1", description: "Production Server" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter JWT token obtained from /auth/login",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            _id: { type: "string", example: "64abc123..." },
            name: { type: "string", example: "Alice Johnson" },
            email: { type: "string", format: "email", example: "alice@example.com" },
            role: { type: "string", enum: ["user", "admin"], example: "user" },
            isActive: { type: "boolean", example: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Task: {
          type: "object",
          properties: {
            _id: { type: "string" },
            title: { type: "string", example: "Implement JWT auth" },
            description: { type: "string", example: "Secure the login endpoint" },
            status: { type: "string", enum: ["todo", "in_progress", "done"], example: "todo" },
            priority: { type: "string", enum: ["low", "medium", "high"], example: "high" },
            dueDate: { type: "string", format: "date-time" },
            owner: { type: "string", description: "User ID" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Error description" },
          },
        },
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { type: "object" },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
  },
  apis: ["./src/routes/**/*.js", "./src/models/*.js"],
};

module.exports = swaggerJsDoc(options);
