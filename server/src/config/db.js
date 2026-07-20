import mongoose from "mongoose";

let hasDatabase = false;
let databaseStatus = {
  connected: false,
  mode: "memory",
  uriSource: "none",
  lastError: "No MongoDB connection attempt yet.",
};

export function resolveMongoUri() {
  if (process.env.MONGO_URI) {
    return {
      uri: process.env.MONGO_URI,
      source: "MONGO_URI",
    };
  }

  if (process.env.MONGODB_URI) {
    return {
      uri: process.env.MONGODB_URI,
      source: "MONGODB_URI",
    };
  }

  return {
    uri: "",
    source: "none",
  };
}

export async function connectDatabase(uri, source = "none") {
  if (!uri) {
    databaseStatus = {
      connected: false,
      mode: "memory",
      uriSource: source,
      lastError: "No Mongo connection string configured.",
    };
    console.warn("Mongo URI not set. Falling back to in-memory persistence.");
    return false;
  }

  try {
    await mongoose.connect(uri);
    hasDatabase = true;
    databaseStatus = {
      connected: true,
      mode: "connected",
      uriSource: source,
      lastError: null,
    };
    console.log("MongoDB connected.");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed. Using in-memory persistence instead.");
    console.error(error.message);
    hasDatabase = false;
    databaseStatus = {
      connected: false,
      mode: "memory",
      uriSource: source,
      lastError: error.message,
    };
    return false;
  }
}

export function isDatabaseReady() {
  return hasDatabase && mongoose.connection.readyState === 1;
}

export function getDatabaseStatus() {
  return {
    ...databaseStatus,
  };
}
