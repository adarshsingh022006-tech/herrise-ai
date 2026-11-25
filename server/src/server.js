import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { demoStore } from './services/demoStore.js';
import { createApp } from './app.js';

async function start() {
  const connected = await connectDatabase();
  if (!connected) {
    await demoStore.ensureSeeded();
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[Server] HerRise AI API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('[Server] Startup error:', err.message);
  process.exit(1);
});
