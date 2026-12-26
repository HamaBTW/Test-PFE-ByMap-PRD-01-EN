import { Schema, model, type Types } from 'mongoose';

export const ROLES = ['admin', 'moderator'] as const;
export type Role = (typeof ROLES)[number];

/** People who use this console. App users are in the separate `users` collection. */
export interface Staff {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  role: Role;
}

export const StaffModel = model(
  'Staff',
  new Schema<Staff>({
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never loaded unless a query asks for it explicitly.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
  }),
  'staff',
);
