import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().min(3).max(64),
  password: z.string().min(6).max(128),
  nickname: z.string().max(64).optional(),
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const createClassSchema = z.object({
  name: z.string().min(1).max(128),
  school: z.string().max(128).optional(),
  department: z.string().max(128).optional(),
  grade: z.string().max(64).optional(),
});

export const joinClassSchema = z.object({
  invite_code: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .pipe(z.string().length(6)),
});

export const createHomeworkSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(2048).optional(),
  naming_rule: z.string().max(256).optional(),
  allowed_exts: z.string().max(128).optional(),
  deadline: z.string().max(64).optional(),
});

export const createFolderSchema = z.object({
  name: z.string().min(1).max(128),
  parent_id: z.number().int().positive().optional(),
  is_public: z.boolean().optional(),
});

export const createVoteSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(2048).optional(),
  type: z.enum(['single', 'multiple']),
  anonymous: z.boolean().optional(),
  options: z.array(z.string().trim().min(1).max(128)).min(2).max(20),
  deadline: z.string().max(64).optional(),
});

export const castVoteSchema = z.object({
  option_indexes: z.array(z.number().int().min(0)).min(1).max(20),
});

export const createNotificationSchema = z.object({
  title: z.string().min(1).max(256),
  content: z.string().max(4096).optional(),
});
