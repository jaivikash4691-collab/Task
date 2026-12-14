import { env } from './config/env.js';
import { createApp } from './app.js';
import { initSchema } from './db/initSchema.js';
import { seedDemoIfEmpty } from './db/seed.js';

async function start() {
  try {
    await initSchema();
    await seedDemoIfEmpty();

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`Neon.bit API listening on http://localhost:${env.port}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `Port ${env.port} is already in use. Stop the existing process or set PORT in server/.env.`
        );
      } else {
        console.error('Server listener error:', err);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error('Failed to start Neon.bit API:', err);
    process.exit(1);
  }
}

start();
