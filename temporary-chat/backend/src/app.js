const express = require("express");
const cors = require("cors");
const env = require("./config/env");
const { AppError } = require("./utils/errors");
const roomsRoutes = require("./routes/rooms.routes");

const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/rooms", roomsRoutes);

app.use("/api", (_req, _res, next) => {
  next(new AppError(404, "API route not found", "NOT_FOUND"));
});

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  const code = error.code || "INTERNAL_ERROR";
  const message = error.message || "Unexpected error";

  if (status >= 500) {
    console.error("[server] internal error:", error);
  }

  res.status(status).json({
    error: {
      code,
      message
    }
  });
});

module.exports = app;
