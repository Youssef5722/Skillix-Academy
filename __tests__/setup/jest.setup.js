// __tests__/setup/jest.setup.js
// Global setup: start MongoDB Memory Server and connect mongoose
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default async function globalSetup() {
  // Load test environment variables
  dotenv.config({ path: path.resolve(__dirname, '../../.env.test') });

  // Start in-memory MongoDB
  let mongod;
  for (let i = 0; i < 3; i++) {
    try {
      mongod = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
      break;
    } catch (e) {
      if (i === 2) throw e;
      console.log('Retrying MongoMemoryServer...', e.message);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  const uri = mongod.getUri();

  // Store on global so teardown can access it
  process.env.MONGODB_URI = uri;
  process.env.MONGO_URL = uri; // dbConnection.js uses MONGO_URL
  global.__MONGOD__ = mongod;

  // Connect mongoose
  await mongoose.connect(uri);
}
