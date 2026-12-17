import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { logger } from '../services/logger.service.js';

export async function connectDatabase() {
  let uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/extensio_ai';

  if (process.env.USE_IN_MEMORY_DB === 'true') {
    const memoryDatabase = await MongoMemoryServer.create();
    uri = memoryDatabase.getUri('extensio_ai');
    logger.warn('Using an in-memory MongoDB database; data will reset when the server stops');
  }

  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    logger.info('MongoDB connected');
  } catch (error) {
    logger.error('MongoDB connection failed', { error: error.message });
    if (process.env.NODE_ENV !== 'production' && process.env.USE_IN_MEMORY_DB !== 'false') {
      const memoryDatabase = await MongoMemoryServer.create();
      await mongoose.connect(memoryDatabase.getUri('extensio_ai'));
      logger.warn('Using an in-memory MongoDB database; data will reset when the server stops');
      return;
    }
    throw error;
  }
}
