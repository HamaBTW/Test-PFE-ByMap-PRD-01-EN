import { randomUUID } from 'node:crypto';
import mongoose, { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { allModels } from '../src/models/index.js';
import { CityModel, ZoneModel } from '../src/models/place.js';
import { PostModel } from '../src/models/post.js';
import { type Report, ReportModel } from '../src/models/report.js';
import { type Role, StaffModel } from '../src/models/staff.js';
import { UserModel } from '../src/models/user.js';
import { hashPassword } from '../src/services/auth.service.js';

// Random values, valid only for this run.
export const JWT_SECRET = randomUUID() + randomUUID();
export const PASSWORD = randomUUID();

/** Connects to a database of its own for the test file, and empties it before each test. */
export function useDatabase() {
  beforeAll(async () => {
    const uri = new URL(inject('mongoUri'));
    uri.pathname = `/test-${randomUUID()}`;
    await connectDb(uri.toString());
  });
  beforeEach(async () => {
    for (const model of allModels) await model.collection.deleteMany({});
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDb();
  });
}

/** A new app each time, so login attempts counted in one test do not affect another. */
export const testApp = () => request(createApp(loadConfig({ MONGO_URI: 'unused', JWT_SECRET })));

export const emailOf = (role: Role) => `${role}@bymap.example`;

export async function createStaff() {
  const passwordHash = await hashPassword(PASSWORD);
  await StaffModel.create([
    { email: emailOf('admin'), role: 'admin', passwordHash },
    { email: emailOf('moderator'), role: 'moderator', passwordHash },
  ]);
}

/** Signs in through the API and returns the header to send with each request. */
export async function signIn(role: Role) {
  const res = await testApp().post('/api/auth/login').send({ email: emailOf(role), password: PASSWORD });
  if (res.status !== 200) throw new Error(`Test sign-in failed: ${res.status}`);
  return { Authorization: `Bearer ${res.body.token}` };
}

export async function createCity(name = 'Sfax') {
  const city = await CityModel.create({ name });
  const zone = await ZoneModel.create({ name: `${name} centre`, cityId: city._id });
  return { cityId: city._id, zoneId: zone._id };
}

type Place = Awaited<ReturnType<typeof createCity>>;

export const createUser = (place: Place, displayName = 'Test user') =>
  UserModel.create({ displayName, ...place });

/** A post by a new author, with one report per entry of `reports`. */
export async function createReportedPost(place: Place, reports: Partial<Report>[] = [{}]) {
  const author = await createUser(place, 'Author');
  const post = await PostModel.create({
    authorId: author._id,
    ...place,
    placeName: 'Test café',
    content: 'Test post',
    createdAt: new Date('2026-01-01T10:00:00Z'),
  });
  const created = await ReportModel.insertMany(
    reports.map((report) => ({
      postId: post._id,
      reporterId: new Types.ObjectId(),
      cityId: place.cityId,
      reason: 'spam',
      createdAt: new Date('2026-01-02T10:00:00Z'),
      ...report,
    })),
  );
  return { author, post, reports: created, reportId: created[0]!._id.toString() };
}
