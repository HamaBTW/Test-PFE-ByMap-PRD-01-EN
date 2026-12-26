import { z } from 'zod';
import { parseEnv } from '../config.js';
import { connectDb, disconnectDb } from '../db.js';
import { seed } from './seed.js';

const password = z.string().min(8, 'choose a password of at least 8 characters');
const seedEnv = z.object({
  MONGO_URI: z.string().min(1),
  SEED_ADMIN_PASSWORD: password,
  SEED_MODERATOR_PASSWORD: password,
});

try {
  const env = parseEnv(seedEnv, process.env);
  await connectDb(env.MONGO_URI);
  const counts = await seed({
    passwords: { admin: env.SEED_ADMIN_PASSWORD, moderator: env.SEED_MODERATOR_PASSWORD },
    reset: process.argv.includes('--reset'),
  });
  console.log(counts ? 'Demo data loaded:' : 'The database already has data: nothing changed.');
  if (counts) console.table(counts);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
