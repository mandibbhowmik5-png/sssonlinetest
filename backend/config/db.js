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

  let mongoUri = (process.env.MONGO_URI || "").trim();
  if (mongoUri.startsWith("MONGO_URI=")) {
    mongoUri = mongoUri.slice("MONGO_URI=".length).trim();
  }
  mongoUri = mongoUri.replace(/^["']+|["']+$/g, "").trim();

  if (!mongoUri || mongoUri.includes("<username>") || mongoUri.includes("<db_password>")) {
    throw new Error(
      "MONGO_URI is not configured or still contains placeholder <username>/<db_password>. Set your real MongoDB Atlas connection string in Render Environment Variables."
    );
  }

  if (
    !mongoUri.startsWith("mongodb://") &&
    !mongoUri.startsWith("mongodb+srv://")
  ) {
    const safeHint = mongoUri.includes("://")
      ? `${mongoUri.split("://")[0]}://...`
      : `starts with "${mongoUri.slice(0, 12)}"`;
    throw new Error(
      `Invalid MONGO_URI (${safeHint}). In Render Environment Variables, Key must be MONGO_URI and Value must be ONLY the mongodb+srv://... URI (no quotes, no MONGO_URI= prefix, and not an https:// Atlas dashboard URL).`
    );
  }

  // Ensure MongoDB Atlas URIs without a database path default to ctet_mock_test
  const connectOptions = {
    serverSelectionTimeoutMS: 15000
  };
  if (mongoUri.startsWith("mongodb+srv://")) {
    const afterHost = mongoUri.replace("mongodb+srv://", "").split("/")[1];
    if (!afterHost || afterHost.startsWith("?")) {
      connectOptions.dbName = process.env.MONGO_DB_NAME || "ctet_mock_test";
    }
  }

  await mongoose.connect(mongoUri, connectOptions);
  console.log(
    `Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`
  );
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
