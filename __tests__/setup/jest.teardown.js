// __tests__/setup/jest.teardown.js
// Global teardown: disconnect mongoose and stop MongoMemoryServer
import mongoose from 'mongoose';

export default async function globalTeardown() {
  await mongoose.disconnect();
  if (global.__MONGOD__) {
    await global.__MONGOD__.stop();
  }
}
