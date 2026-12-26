import { Schema, model, type Types } from 'mongoose';

export const POST_STATUSES = ['published', 'removed'] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export interface Post {
  _id: Types.ObjectId;
  authorId: Types.ObjectId;
  cityId: Types.ObjectId;
  zoneId: Types.ObjectId;
  placeName: string;
  content: string;
  status: PostStatus;
  createdAt: Date;
}

export const PostModel = model(
  'Post',
  new Schema<Post>({
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    cityId: { type: Schema.Types.ObjectId, ref: 'City', required: true },
    zoneId: { type: Schema.Types.ObjectId, ref: 'Zone', required: true },
    placeName: { type: String, required: true },
    content: { type: String, required: true },
    status: { type: String, enum: POST_STATUSES, default: 'published', required: true },
    createdAt: { type: Date, required: true },
  }),
  'posts',
);
