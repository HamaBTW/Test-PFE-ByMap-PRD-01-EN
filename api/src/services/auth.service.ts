import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Types } from 'mongoose';
import { unauthorized } from '../lib/errors.js';
import { type Role, StaffModel } from '../models/staff.js';

export interface Actor {
  id: Types.ObjectId;
  email: string;
  role: Role;
}

const BCRYPT_ROUNDS = 10;
// Compared when the email is unknown, so both failures take about the same time.
const DUMMY_HASH = bcrypt.hashSync('no-account-uses-this', BCRYPT_ROUNDS);

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);

export async function login(
  email: string,
  password: string,
  options: { jwtSecret: string; expiresInSeconds: number },
) {
  const staff = await StaffModel.findOne({ email: email.toLowerCase() })
    .select('+passwordHash')
    .lean();
  const passwordMatches = await bcrypt.compare(password, staff?.passwordHash ?? DUMMY_HASH);
  if (!staff || !passwordMatches) throw unauthorized('Incorrect email or password.');

  const token = jwt.sign({}, options.jwtSecret, {
    algorithm: 'HS256',
    subject: staff._id.toString(),
    expiresIn: options.expiresInSeconds,
  });
  return { token, user: { email: staff.email, role: staff.role } };
}

export async function actorFromToken(token: string, jwtSecret: string): Promise<Actor> {
  let staffId: string | undefined;
  try {
    const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    staffId = typeof payload === 'string' ? undefined : payload.sub;
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }
  const staff = staffId ? await StaffModel.findById(staffId).lean() : null;
  if (!staff) throw unauthorized();
  return { id: staff._id, email: staff.email, role: staff.role };
}
