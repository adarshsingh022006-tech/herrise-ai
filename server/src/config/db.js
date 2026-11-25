import mongoose from 'mongoose';
import { env } from './env.js';

let dbConnected = false;

export async function connectDatabase() {
  // On serverless hosts without a remote MONGODB_URI, avoid waiting on localhost:27017
  if (
    process.env.VERCEL &&
    (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('127.0.0.1'))
  ) {
    dbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbConnected = true;
    console.log('[DB] Connected to MongoDB');
    return true;
  } catch (error) {
    dbConnected = false;
    console.warn(`[DB] MongoDB unavailable (${error.message}).`);
    if (!env.enableDemoFallback) {
      throw error;
    }
    console.warn('[DB] Running in clearly labeled Non-Persistent Demo Preview mode.');
    return false;
  }
}

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
