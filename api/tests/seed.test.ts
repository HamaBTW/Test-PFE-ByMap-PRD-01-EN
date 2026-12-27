import { readFileSync } from 'node:fs';
import mongoose, { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { DAY_MS } from '../src/lib/time.js';
import { AuditLogModel } from '../src/models/audit-log.js';
import { CityModel, ZoneModel } from '../src/models/place.js';
import { PostModel } from '../src/models/post.js';
import { REPORT_REASONS, ReportModel } from '../src/models/report.js';
import { UserModel } from '../src/models/user.js';
import { seed } from '../src/seed/seed.js';
import { PASSWORD, createCity, signIn, useDatabase } from './helpers.js';

useDatabase();
const now = new Date('2026-06-30T12:00:00Z');
const passwords = { admin: PASSWORD, moderator: PASSWORD };

describe('demo data', () => {
  it('reaches the sizes asked for, spread over 30 days and all reasons', async () => {
    await seed({ passwords, now });

    expect(await CityModel.countDocuments()).toBeGreaterThanOrEqual(3);
    expect(await ZoneModel.countDocuments()).toBeGreaterThanOrEqual(10);
    expect(await UserModel.countDocuments()).toBeGreaterThanOrEqual(50);
    expect(await PostModel.countDocuments()).toBeGreaterThanOrEqual(200);

    const reports = await ReportModel.find().sort({ createdAt: 1 }).lean();
    expect(reports.length).toBeGreaterThanOrEqual(60);
    expect(new Set(reports.map((r) => r.reason))).toEqual(new Set(REPORT_REASONS));
    const ages = reports.map((r) => (now.getTime() - r.createdAt.getTime()) / DAY_MS);
    expect(Math.max(...ages)).toBeLessThanOrEqual(30);
    expect(Math.max(...ages)).toBeGreaterThan(29);
    expect(Math.min(...ages)).toBeGreaterThanOrEqual(0);
    expect(Math.min(...ages)).toBeLessThan(1);
  });

  it('is consistent: closed reports have a past decision and a matching log entry', async () => {
    await seed({ passwords, now });

    const closed = await ReportModel.find({ status: { $ne: 'open' } }).lean();
    const logs = await AuditLogModel.find().lean();
    const loggedIds = logs.flatMap((l) =>
      (l.after.reports as { ids: object[] }).ids.map((id) => id.toString()),
    );
    expect(loggedIds.sort()).toEqual(closed.map((r) => r._id.toString()).sort());
    for (const report of closed) {
      expect(report.decision?.reason).toBeTruthy();
      expect(report.closedAt!.getTime()).toBeGreaterThan(report.createdAt.getTime());
      expect(report.closedAt!.getTime()).toBeLessThanOrEqual(now.getTime());
    }
  });

  it('does not touch existing data unless a reset is asked for', async () => {
    await seed({ passwords, now });
    const total = await ReportModel.countDocuments();

    expect(await seed({ passwords, now })).toBeNull();
    expect(await seed({ passwords, now, reset: true })).not.toBeNull();
    expect(await ReportModel.countDocuments()).toBe(total);
  });

  it('refuses to mix with the data of another project', async () => {
    await createCity();
    await expect(seed({ passwords, now })).rejects.toThrow('Use an empty database');
    expect(await PostModel.countDocuments()).toBe(0);
  });
});

describe('database/seed.mongodb.js', () => {
  /** Runs the script with a stand-in for the few mongosh features it uses. */
  async function loadScript() {
    const script = readFileSync(new URL('../../database/seed.mongodb.js', import.meta.url), 'utf8');
    const inserts: Promise<unknown>[] = [];
    const collection = (name: string) => ({
      countDocuments: () => 0,
      insertMany: (docs: object[]) => {
        inserts.push(mongoose.connection.collection(name).insertMany(docs));
      },
    });
    const db = new Proxy({}, {
      get: (_, name: string) => (name === 'getCollection' ? collection : collection(name)),
    });
    const run = new Function('db', 'ObjectId', 'print', script);
    run(db, (id: string) => new Types.ObjectId(id), () => {});
    await Promise.all(inserts);
  }

  it('loads valid, recent data without any password', async () => {
    await loadScript();

    expect(await PostModel.countDocuments()).toBe(200);
    for (const model of [UserModel, PostModel, ReportModel, AuditLogModel] as mongoose.Model<unknown>[]) {
      for (const doc of await model.find()) await doc.validate();
    }
    const [latest] = await ReportModel.find().sort({ createdAt: -1 }).limit(1);
    expect(Date.now() - latest!.createdAt.getTime()).toBeLessThan(DAY_MS);
    await expect(signIn('admin')).rejects.toThrow('401');
  });

  it('lets the seed command set the missing passwords, once', async () => {
    await loadScript();
    expect(await seed({ passwords })).toBeNull();
    await signIn('admin');
    await signIn('moderator');

    // An account that already has a password keeps it.
    await seed({ passwords: { admin: 'another-one', moderator: 'another-one' } });
    await signIn('admin');
  });
});
