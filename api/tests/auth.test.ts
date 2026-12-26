import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it } from 'vitest';
import { StaffModel } from '../src/models/staff.js';
import { JWT_SECRET, PASSWORD, createStaff, emailOf, signIn, testApp, useDatabase } from './helpers.js';

useDatabase();
beforeEach(createStaff);

const login = (body: object) => testApp().post('/api/auth/login').send(body);

describe('sign-in', () => {
  it('returns a token and the role, never the password hash', async () => {
    const res = await login({ email: emailOf('admin'), password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ email: emailOf('admin'), role: 'admin' });
    expect(jwt.verify(res.body.token, JWT_SECRET)).toHaveProperty('exp');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: emailOf('admin'), password: 'wrong' });
    const unknownEmail = await login({ email: 'nobody@bymap.example', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('refuses a query object in place of the email', async () => {
    const res = await login({ email: { $ne: null }, password: PASSWORD });
    expect(res.status).toBe(400);
  });

  it('blocks repeated failed attempts', async () => {
    const app = testApp();
    const attempt = () =>
      app.post('/api/auth/login').send({ email: emailOf('admin'), password: 'wrong' });
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);

    expect((await attempt()).status).toBe(429);
  });
});

describe('protected routes', () => {
  const routes = ['/api/reports', '/api/cities', '/api/stats', '/api/audit-logs', '/api/campaigns'];

  it.each(routes)('%s refuses a request without a token', async (route) => {
    expect((await testApp().get(route)).status).toBe(401);
  });

  it.each([
    ['signed with another secret', () => jwt.sign({}, 'another-secret', { subject: 'x' })],
    ['expired', () => jwt.sign({}, JWT_SECRET, { subject: 'x', expiresIn: -1 })],
    ['unsigned', () => jwt.sign({}, '', { subject: 'x', algorithm: 'none' })],
  ])('refuses a token that is %s', async (_name, createToken) => {
    const res = await testApp()
      .get('/api/reports')
      .set('Authorization', `Bearer ${createToken()}`);
    expect(res.status).toBe(401);
  });

  it('applies a role change to tokens already issued', async () => {
    const admin = await signIn('admin');
    expect((await testApp().get('/api/audit-logs').set(admin)).status).toBe(200);

    await StaffModel.updateOne({ email: emailOf('admin') }, { role: 'moderator' });

    expect((await testApp().get('/api/audit-logs').set(admin)).status).toBe(403);
  });
});
