import mongoose from 'mongoose';
import { allModels } from './models/index.js';

export async function connectDb(uri: string): Promise<void> {
  await mongoose.connect(uri);
  // Collections and indexes must exist before the first transaction uses them.
  await Promise.all(allModels.map((model) => model.init()));
}

export const disconnectDb = () => mongoose.disconnect();
