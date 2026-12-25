import mongoose from "mongoose";
import config from "./config.js";

const pool = globalThis.kravionaMongo ??= {};

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!config.MONGO_URI) throw new Error("MONGO_URI is not configured");
  if (!pool.pending) {
    pool.pending = mongoose
      .connect(config.MONGO_URI, {
        dbName: config.DB_NAME,
        maxPoolSize: process.env.VERCEL ? 5 : 10,
        minPoolSize: process.env.VERCEL ? 0 : 2,
        maxIdleTimeMS: process.env.VERCEL ? 10000 : 60000,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 30000,
        connectTimeoutMS: 10000,
        family: 4,
      })
      .then((db) => db.connection)
      .finally(() => { pool.pending = null; });
  }
  return pool.pending;
};

export default connectDB;
