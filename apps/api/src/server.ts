import http from 'node:http';
import mongoose from 'mongoose';
import { config } from './config.js';
import { connectDatabase } from './utils.js';
import { initModels } from './models.js';
import { seedDemo } from './seed.js';
import { createApp } from './app.js';
async function main() {
  let connected = false;
  for (let attempt = 0; attempt < 90; attempt++) {
    try {
      await connectDatabase();
      connected = true;
      break;
    } catch (error) {
      if (attempt % 6 === 0)
        console.log('Waiting for MongoDB… Start npm run db, or configure MONGO_URI.');
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  if (!connected)
    throw new Error('MongoDB is unavailable. Check the database process and MONGO_URI.');
  await initModels();
  if (process.env.SEED_DEMO === 'true') {
    if (config.production) throw new Error('Disable SEED_DEMO in production');
    await seedDemo();
  }
  const server = http.createServer(createApp());
  server.listen(config.port, '0.0.0.0', () =>
    console.log(`CampusCart API: http://localhost:${config.port}`),
  );
  async function shutdown() {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
