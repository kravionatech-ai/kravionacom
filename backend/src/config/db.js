import mongoose from "mongoose";
import dns from "node:dns";

import config from "./config.js";

if (!process.env.VERCEL) {
  dns.setServers(["1.1.1.1", "8.8.8.8"]);
}

let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!config.MONGO_URI) {
    const err = new Error("MONGO_URI environment variable is not configured.");
    if (process.env.VERCEL) throw err;
    console.error("❌", err.message);
    process.exit(1);
  }

  if (!cachedPromise) {
    console.log("Connecting to MongoDB...");
    cachedPromise = mongoose
      .connect(config.MONGO_URI, {
        dbName: config.DB_NAME,
      })
      .then((db) => {
        console.log("✅ MongoDB Connected");
        return db.connection;
      })
      .catch((error) => {
        cachedPromise = null;
        console.error("❌ MongoDB Connection Failed:", error.message);
        if (process.env.VERCEL) throw error;
        process.exit(1);
      });
  }

  return cachedPromise;
};

export default connectDB;
