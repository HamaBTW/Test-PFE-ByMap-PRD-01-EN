import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connectDb, disconnectDb } from './db.js';

try {
  const config = loadConfig();
  await connectDb(config.MONGO_URI);
  const server = createApp(config).listen(config.PORT, () => {
    console.log(`API listening on port ${config.PORT}`);
  });

  const shutdown = () => server.close(() => void disconnectDb());
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
