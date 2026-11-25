import { connectDatabase, isDbConnected } from '../server/src/config/db.js';
import { demoStore } from '../server/src/services/demoStore.js';
import { createApp } from '../server/src/app.js';

const app = createApp();
let initPromise = null;

async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      const connected = await connectDatabase();
      if (!connected || !isDbConnected()) {
        await demoStore.ensureSeeded();
      }
    })();
  }
  await initPromise;
}

export default async function handler(req, res) {
  await ensureReady();
  return app(req, res);
}
