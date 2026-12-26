import mongoose from 'mongoose';
import { allModels } from '../models/index.js';
import { AuditLogModel } from '../models/audit-log.js';
import { CityModel, ZoneModel } from '../models/place.js';
import { PostModel } from '../models/post.js';
import { ReportModel } from '../models/report.js';
import { type Role, StaffModel } from '../models/staff.js';
import { UserModel } from '../models/user.js';
import { hashPassword } from '../services/auth.service.js';
import { buildDemoData } from './demo-data.js';

export const DEMO_EMAILS = {
  admin: 'admin@bymap.example',
  moderator: 'moderator@bymap.example',
} as const satisfies Record<Role, string>;

export interface SeedOptions {
  passwords: Record<Role, string>;
  /** Empties every collection first. Without it, a database that has data is left alone. */
  reset?: boolean;
  now?: Date;
}

/** Loads the demo data in one transaction. Returns null if there was already data. */
export async function seed({ passwords, reset = false, now = new Date() }: SeedOptions) {
  const account = async (role: Role) => ({
    _id: new mongoose.Types.ObjectId(),
    email: DEMO_EMAILS[role],
    passwordHash: await hashPassword(passwords[role]),
    role,
  });
  const staff = { admin: await account('admin'), moderator: await account('moderator') };

  return mongoose.connection.transaction(async (session) => {
    if (reset) {
      // The driver is used directly because the audit log model refuses deletions.
      for (const model of allModels) await model.collection.deleteMany({}, { session });
    } else if (await StaffModel.exists({}).session(session)) {
      return null;
    }

    const data = buildDemoData(now, staff);
    await StaffModel.insertMany(Object.values(staff), { session });
    await CityModel.insertMany(data.cities, { session });
    await ZoneModel.insertMany(data.zones, { session });
    await UserModel.insertMany(data.users, { session });
    await PostModel.insertMany(data.posts, { session });
    await ReportModel.insertMany(data.reports, { session });
    await AuditLogModel.insertMany(data.auditLogs, { session });

    return Object.fromEntries(Object.entries(data).map(([name, docs]) => [name, docs.length]));
  });
}
