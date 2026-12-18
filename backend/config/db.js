import mongoose from "mongoose";

let memoryServer = null;

/**
 * Connect to MongoDB Atlas (primary) or mongodb-memory-server (dev-only fallback when USE_IN_MEMORY_DB=true).
 */
export async function connectDB() {
  const useMemory =
    process.env.USE_IN_MEMORY_DB === "true" &&
    process.env.NODE_ENV !== "production";

  if (useMemory) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log("Connected to in-memory MongoDB (development mode)");
    return;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || mongoUri.includes("<username>")) {
    throw new Error(
      "MONGO_URI is not configured. Set a valid MongoDB Atlas connection string in backend/.env or set USE_IN_MEMORY_DB=true for local development."
    );
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 15000
  });
  console.log(
    `Connected to MongoDB: ${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name}`
  );
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
