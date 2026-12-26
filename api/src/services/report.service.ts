import type { QueryFilter, Types } from 'mongoose';
import { notFound } from '../lib/errors.js';
import type { Page } from '../lib/validation.js';
import { CityModel, ZoneModel } from '../models/place.js';
import { PostModel } from '../models/post.js';
import {
  type Report,
  ReportModel,
  type ReportReason,
  type ReportStatus,
} from '../models/report.js';
import { StaffModel } from '../models/staff.js';
import { UserModel } from '../models/user.js';

export interface ReportFilters {
  status?: ReportStatus;
  reason?: ReportReason;
  cityId?: string;
  page: number;
  limit: number;
}

const byId = <T extends { _id: Types.ObjectId }>(docs: T[]) =>
  new Map(docs.map((doc) => [doc._id.toString(), doc]));

export async function listReports({ page, limit, ...filters }: ReportFilters) {
  const query: QueryFilter<Report> = {};
  if (filters.status) query.status = filters.status;
  if (filters.reason) query.reason = filters.reason;
  if (filters.cityId) query.cityId = filters.cityId;

  const [reports, total] = await Promise.all([
    ReportModel.find(query)
      // _id breaks ties so that pages never overlap.
      .sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ReportModel.countDocuments(query),
  ]);
  const [posts, cities] = await Promise.all([
    PostModel.find({ _id: { $in: reports.map((r) => r.postId) } }).lean(),
    CityModel.find({ _id: { $in: reports.map((r) => r.cityId) } }).lean(),
  ]);
  const postById = byId(posts);
  const cityById = byId(cities);

  const items = reports.map((report) => {
    const post = postById.get(report.postId.toString());
    return {
      id: report._id.toString(),
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt,
      closedAt: report.closedAt,
      city: cityById.get(report.cityId.toString())?.name ?? null,
      post: post && {
        id: post._id.toString(),
        placeName: post.placeName,
        content: post.content,
      },
    };
  });
  return { items, page, limit, total } satisfies Page<unknown>;
}

export async function getReport(id: string) {
  const report = await ReportModel.findById(id).lean();
  if (!report) throw notFound('This report does not exist.');
  const post = await PostModel.findById(report.postId).lean();
  if (!post) throw notFound('The reported post does not exist.');

  const [author, reporter, city, zone, postReports, decidedBy] = await Promise.all([
    UserModel.findById(post.authorId).lean(),
    UserModel.findById(report.reporterId).lean(),
    CityModel.findById(post.cityId).lean(),
    ZoneModel.findById(post.zoneId).lean(),
    ReportModel.find({ postId: post._id }).sort({ createdAt: 1, _id: 1 }).lean(),
    report.decision ? StaffModel.findById(report.decision.staffId).lean() : null,
  ]);

  return {
    id: report._id.toString(),
    reason: report.reason,
    status: report.status,
    createdAt: report.createdAt,
    closedAt: report.closedAt,
    reporter: reporter?.displayName ?? null,
    decision: report.decision && {
      action: report.decision.action,
      reason: report.decision.reason,
      by: decidedBy?.email ?? null,
    },
    post: {
      id: post._id.toString(),
      placeName: post.placeName,
      content: post.content,
      status: post.status,
      createdAt: post.createdAt,
      city: city?.name ?? null,
      zone: zone?.name ?? null,
    },
    author: author && {
      id: author._id.toString(),
      displayName: author.displayName,
      status: author.status,
      warningCount: author.warningCount,
    },
    otherReports: postReports
      .filter((r) => !r._id.equals(report._id))
      .map((r) => ({
        id: r._id.toString(),
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt,
      })),
    openReportsOnPost: postReports.filter((r) => r.status === 'open').length,
  };
}
