import mongoose from 'mongoose';
import { allModels } from './models/index.js';

export async function connectDb(uri: string): Promise<void> {
  await mongoose.connect(uri);
  await requireTransactions();
  // Collections and indexes must exist before the first transaction uses them.
  await Promise.all(allModels.map((model) => model.init()));
}

/** Decisions need transactions, which a standalone MongoDB server refuses. Better to say so at once. */
async function requireTransactions(): Promise<void> {
  const server = await mongoose.connection.db!.admin().command({ hello: 1 });
  const isReplicaSet = Boolean(server.setName);
  const isShardedCluster = server.msg === 'isdbgrid';
  if (!isReplicaSet && !isShardedCluster) {
    throw new Error(
      'This MongoDB server is standalone, but the API needs transactions. ' +
        'Start it as a replica set (see "Use your own MongoDB" in the README).',
    );
  }
}

export const disconnectDb = () => mongoose.disconnect();
