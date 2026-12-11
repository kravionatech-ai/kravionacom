import mongoose from "mongoose";
import dns from "node:dns";

import config from "./config.js";

if (!process.env.VERCEL) {
  dns.setServers(["1.1.1.1", "8.8.8.8"]);
}

let cachedPromise = null;
let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("disconnected", () => {
    cachedPromise = null;
  });

  mongoose.connection.on("error", () => {
    cachedPromise = null;
  });
};

const connectDB = async () => {
  attachConnectionListeners();

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3) {
    cachedPromise = null;
  }

  if (!config.MONGO_URI) {
    const err = new Error("MONGO_URI environment variable is not configured.");
    if (process.env.VERCEL || process.env.NODE_ENV === "test") throw err;
    console.error("❌", err.message);
    process.exit(1);
  }

  if (!cachedPromise) {
    console.log("Connecting to MongoDB...");
    cachedPromise = mongoose
      .connect(config.MONGO_URI, {
        dbName: config.DB_NAME,
        maxPoolSize: process.env.VERCEL ? 5 : 10,
        minPoolSize: 0,
        maxIdleTimeMS: 10000,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 30000,
        connectTimeoutMS: 10000,
        family: 4,
      })
      .then((db) => {
        console.log("✅ MongoDB Connected");
        return db.connection;
      })
      .catch((error) => {
        cachedPromise = null;
        console.error("❌ MongoDB Connection Failed:", error.message);
        if (process.env.VERCEL || process.env.NODE_ENV === "test") throw error;
        process.exit(1);
      });
  }

  return cachedPromise;
};

export default connectDB;
