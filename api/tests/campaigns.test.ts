import { Types } from 'mongoose';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuditLogModel } from '../src/models/audit-log.js';
import { CampaignModel } from '../src/models/campaign.js';
import { UserModel } from '../src/models/user.js';
import type { Role } from '../src/models/staff.js';
import { createCity, createStaff, createUser, signIn, testApp, useDatabase } from './helpers.js';

useDatabase();

let headers: Record<Role, { Authorization: string }>;
beforeEach(async () => {
  await createStaff();
  headers = { admin: await signIn('admin'), moderator: await signIn('moderator') };
});

const create = (target: object, scheduledAt: string, role: Role = 'admin') =>
  testApp()
    .post('/api/campaigns')
    .set(headers[role])
    .send({ title: 'Offers', message: 'New offers near you', target, scheduledAt });

describe('campaigns', () => {
  it('targets the active users of the chosen city or zone', async () => {
    const sfax = await createCity('Sfax');
    const tunis = await createCity('Tunis');
    await createUser(sfax, 'Sfax user');
    await createUser(tunis, 'Tunis user');
    const suspended = await createUser(sfax, 'Suspended user');
    await UserModel.updateOne({ _id: suspended._id }, { status: 'suspended' });

    const byCity = await create({ type: 'city', id: sfax.cityId }, '2099-05-10T12:00:00+01:00');
    const byZone = await create({ type: 'zone', id: tunis.zoneId }, '2099-05-10T12:00:00+01:00');

    const names = (res: typeof byCity) =>
      res.body.plan.map((l: { displayName: string }) => l.displayName);
    expect(byCity.status).toBe(201);
    expect(names(byCity)).toEqual(['Sfax user']);
    expect(names(byZone)).toEqual(['Tunis user']);
  });

  it('delays quiet hours, applies the cap across campaigns and logs each creation', async () => {
    const sfax = await createCity();
    await createUser(sfax);
    const target = { type: 'city', id: sfax.cityId };

    const first = await create(target, '2099-05-10T23:00:00+01:00');
    const second = await create(target, '2099-05-11T10:00:00+01:00');
    const third = await create(target, '2099-05-11T12:00:00+01:00');

    expect(first.body.plan[0]).toMatchObject({
      status: 'delayed',
      sendAt: '2099-05-11T07:00:00.000Z',
    });
    expect(second.body.plan[0].status).toBe('on_time');
    expect(third.body.plan[0]).toMatchObject({ status: 'skipped', sendAt: null });
    expect(third.body.summary).toEqual({ audience: 1, onTime: 0, delayed: 0, skipped: 1 });
    expect(await AuditLogModel.countDocuments({ action: 'create_campaign' })).toBe(3);
  });

  it('refuses a moderator, an unknown target and a past date', async () => {
    const sfax = await createCity();
    const target = { type: 'city', id: sfax.cityId };
    const future = '2099-05-10T12:00:00+01:00';

    expect((await create(target, future, 'moderator')).status).toBe(403);
    expect((await create({ type: 'city', id: new Types.ObjectId() }, future)).status).toBe(404);
    expect((await create(target, '2020-01-01T12:00:00+01:00')).status).toBe(400);
    expect(await CampaignModel.countDocuments()).toBe(0);
  });
});
