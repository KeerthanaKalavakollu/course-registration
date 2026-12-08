/**
 * ==============================================================================
 * University Course Registration and Academic Management System
 * Backend REST API Server (Node.js + Express + Official MongoDB Node Driver)
 * ==============================================================================
 */

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDB } = require("./config/db");

// Import Route Handlers
const authRoutes = require("./routes/authRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const studentRoutes = require("./routes/studentRoutes");
const courseRoutes = require("./routes/courseRoutes");
const semesterRoutes = require("./routes/semesterRoutes");
const offeringRoutes = require("./routes/offeringRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const demoRoutes = require("./routes/demoRoutes");

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
  credentials: true
}));
app.use(express.json());

// Request logger for development
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== "test") {
      console.log(`[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    database: "universityDB",
    engine: "Local MongoDB Community Server",
    driver: "Official MongoDB Node.js Driver (mongodb)",
    timestamp: new Date().toISOString()
  });
});

// Mount Academic REST API Routes
app.use("/api/auth", authRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/semesters", semesterRoutes);
app.use("/api/offerings", offeringRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/database-demo", demoRoutes);

// 404 Handler for undefined API routes
app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint '${req.originalUrl}' does not exist.`
  });
});

// Global Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("[Unhandled Error]:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error.",
    error: process.env.NODE_ENV === "development" ? err.stack : undefined
  });
});

// Start Server and Connect Database
async function startServer() {
  try {
    await connectDB();
    const server = app.listen(PORT, () => {
      console.log(`================================================================`);
      console.log(`  University Management Backend Server Running on Port ${PORT}`);
      console.log(`  Health Check: http://localhost:${PORT}/api/health`);
      console.log(`  Database Demo: http://localhost:${PORT}/api/database-demo/summary`);
      console.log(`================================================================`);
    });
    return server;
  } catch (err) {
    console.error("FATAL: Failed to start server:", err.message);
    process.exit(1);
  }
}

// Only launch if executed directly
if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
