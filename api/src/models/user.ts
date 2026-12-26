import { Schema, model, type Types } from 'mongoose';

export const USER_STATUSES = ['active', 'suspended'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** ByMap app user: writes posts, sends reports and receives notifications. */
export interface User {
  _id: Types.ObjectId;
  displayName: string;
  cityId: Types.ObjectId;
  zoneId: Types.ObjectId;
  status: UserStatus;
  warningCount: number;
}

const userSchema = new Schema<User>({
  displayName: { type: String, required: true },
  cityId: { type: Schema.Types.ObjectId, ref: 'City', required: true },
  zoneId: { type: Schema.Types.ObjectId, ref: 'Zone', required: true },
  status: { type: String, enum: USER_STATUSES, default: 'active', required: true },
  warningCount: { type: Number, default: 0, min: 0, required: true },
});
userSchema.index({ cityId: 1, status: 1 });
userSchema.index({ zoneId: 1, status: 1 });

export const UserModel = model('User', userSchema, 'users');
