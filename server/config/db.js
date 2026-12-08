/**
 * Local MongoDB Connection Configuration
 * Uses official MongoDB Node.js driver (mongodb package)
 */
const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/universityDB";
const dbName = process.env.DB_NAME || "universityDB";

let client = null;
let db = null;

async function connectDB() {
  if (db) return db;
  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db(dbName);
    console.log(`[MongoDB] Connected to database: ${dbName} (${uri})`);
    return db;
  } catch (err) {
    console.error("[MongoDB] Connection error:", err.message);
    throw err;
  }
}

function getDB() {
  if (!db) {
    throw new Error("Database not initialized. Please call connectDB first.");
  }
  return db;
}

function getClient() {
  return client;
}

module.exports = { connectDB, getDB, getClient };
