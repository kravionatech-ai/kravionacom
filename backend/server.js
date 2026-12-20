import "./src/config/env.js";
import mongoose from "mongoose";
import app from "./src/apps/app.js";
import config from "./src/config/config.js";
import connectDB from "./src/config/db.js";

const port = Number(config.PORT) || 5000;

const server = app.listen(port, () => {
  console.log(`Kraviona Express backend running on http://localhost:${port}`);
});

connectDB()
  .then(() => {
    console.log(`MongoDB connected (${config.DB_NAME || "default"})`);
  })
  .catch((error) => {
    console.error("Initial MongoDB connection failed:", error?.message || error);
  });

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down Express server...`);
  server.close(async () => {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
    } finally {
      process.exit(0);
    }
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
