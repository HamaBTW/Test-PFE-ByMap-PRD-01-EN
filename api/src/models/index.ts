import type { Model } from 'mongoose';
import { AuditLogModel } from './audit-log.js';
import { CampaignModel, PlannedNotificationModel } from './campaign.js';
import { CityModel, ZoneModel } from './place.js';
import { PostModel } from './post.js';
import { ReportModel } from './report.js';
import { StaffModel } from './staff.js';
import { UserModel } from './user.js';

export const allModels = [
  CityModel,
  ZoneModel,
  StaffModel,
  UserModel,
  PostModel,
  ReportModel,
  AuditLogModel,
  CampaignModel,
  PlannedNotificationModel,
] as unknown as Model<unknown>[];
