import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose, { connect } from "mongoose";

// Load controllers & middleware
import { register, login } from "./controllers/authController.js";
import {
  getMyTasks,
  createTask,
  updateTask,
  deleteTask,
} from "./controllers/taskController.js";
import {
  getUsers,
  updateUserStatus,
  deleteUser,
  getAllTasks,
  getActivityLogs,
} from "./controllers/adminController.js";
import { protect, authorize } from "./middleware/auth.js";

dotenv.config();

const app = express();
const port = process.env.PORT;

// Enable CORS with support for credentials & local frontend access
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());

const connectDB = async () => {
  try {
    const connStr = process.env.MONGO_URI || port;
    console.log(`Connecting to database at ${connStr}...`);
    await mongoose.connect(connStr);
    console.log("MongoDB connected successfully.");
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
  }
};
connectDB();

//Test Route
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date() });
});

// Auth Routes
app.post("/api/auth/register", register);
app.post("/api/auth/login", login);

// Task Routes (Protected - standard CRUD)
app.get("/api/tasks", protect, getMyTasks);
app.post("/api/tasks", protect, createTask);
app.put("/api/tasks/:id", protect, updateTask);
app.delete("/api/tasks/:id", protect, deleteTask);

// Admin Routes (Protected + Restricted to Admin only)
app.get("/api/admin/users", protect, authorize("Admin"), getUsers);
app.put(
  "/api/admin/users/:id/status",
  protect,
  authorize("Admin"),
  updateUserStatus,
);
app.delete("/api/admin/users/:id", protect, authorize("Admin"), deleteUser);
app.get("/api/admin/tasks", protect, authorize("Admin"), getAllTasks);
app.get("/api/admin/logs", protect, authorize("Admin"), getActivityLogs);

// Global 404 Route
app.use("*", (req, res) => {
  res.status(404).json({ message: `API route ${req.baseUrl} not found` });
});

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: err.message || "Something went wrong inside the server.",
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
});

app.listen(PORT, () => {
  console.log(
    `Server listening in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`,
  );
});
