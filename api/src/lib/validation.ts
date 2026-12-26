import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a valid id');

export const idParams = z.object({ id: objectId });

export const pagination = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}
