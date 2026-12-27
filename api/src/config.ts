import { z } from 'zod';

/** The MongoDB started by Docker Compose, seen from this computer. */
const BUNDLED_MONGO_URI =
  'mongodb://localhost:27018/bymap?replicaSet=rs0&directConnection=true';

/** Empty means the bundled database. The database name is required: without it MongoDB uses "test". */
export const mongoUri = z
  .string()
  .default('')
  .transform((uri) => uri.trim() || BUNDLED_MONGO_URI)
  .pipe(
    z
      .string()
      .regex(
        /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+(\?.*)?$/,
        'must look like mongodb://host:27017/bymap or mongodb+srv://user:password@host/bymap, with a database name',
      ),
  );

const configSchema = z.object({
  MONGO_URI: mongoUri,
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(8 * 60 * 60),
  PORT: z.coerce.number().int().positive().default(3000),
  /** Number of reverse proxies in front of the API, so rate limiting sees the real client IP. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export type Config = z.infer<typeof configSchema>;

/** Validates environment variables and stops with a readable message if one is missing. */
export function parseEnv<T extends z.ZodType>(schema: T, env: NodeJS.ProcessEnv): z.infer<T> {
  const result = schema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment variables (see .env.example):\n${problems.join('\n')}`);
  }
  return result.data;
}

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config =>
  parseEnv(configSchema, env);
