import { MongoMemoryReplSet } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

/**
 * One MongoDB replica set for the whole run (transactions need one); each test file uses its own
 * database. Set TEST_MONGO_URI to use an existing server instead of downloading MongoDB.
 */
export default async function setup(project: TestProject) {
  if (process.env.TEST_MONGO_URI) {
    project.provide('mongoUri', process.env.TEST_MONGO_URI);
    return;
  }
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  project.provide('mongoUri', replSet.getUri());
  return () => replSet.stop();
}
