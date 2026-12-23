import { sqliteTable, integer, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

// 用户（Web 端采用 username/password 登录，原 Go 端为 OpenID，此处适配 Web）
export const users = sqliteTable(
  'users',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    username: text('username', { length: 64 }).notNull(),
    passwordHash: text('password_hash', { length: 128 }).notNull(),
    nickname: text('nickname', { length: 64 }),
    avatar: text('avatar', { length: 512 }),
    role: text('role', { length: 20 }).notNull().default('student'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('users_username_unique').on(t.username)],
);

export const classes = sqliteTable(
  'classes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name', { length: 128 }).notNull(),
    school: text('school', { length: 128 }),
    department: text('department', { length: 128 }),
    grade: text('grade', { length: 64 }),
    inviteCode: text('invite_code', { length: 6 }).notNull(),
    ownerId: integer('owner_id').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('classes_invite_code_unique').on(t.inviteCode), index('classes_owner_id_idx').on(t.ownerId)],
);

export const classMembers = sqliteTable(
  'class_members',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id').notNull(),
    classId: integer('class_id').notNull(),
    role: text('role', { length: 20 }).notNull(),
    joinedAt: text('joined_at').notNull(),
  },
  (t) => [
    uniqueIndex('cm_user_class_unique').on(t.userId, t.classId),
    index('cm_user_id_idx').on(t.userId),
    index('cm_class_id_idx').on(t.classId),
  ],
);

export const homework = sqliteTable(
  'homework',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    classId: integer('class_id').notNull(),
    title: text('title', { length: 256 }).notNull(),
    description: text('description'),
    namingRule: text('naming_rule', { length: 256 }),
    allowedExts: text('allowed_exts', { length: 128 }),
    deadline: text('deadline'),
    createdBy: integer('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('hw_class_id_idx').on(t.classId), index('hw_created_by_idx').on(t.createdBy)],
);

export const submissions = sqliteTable(
  'submissions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    homeworkId: integer('homework_id').notNull(),
    userId: integer('user_id').notNull(),
    fileName: text('file_name', { length: 256 }).notNull(),
    fileUrl: text('file_url', { length: 512 }).notNull(),
    fileSize: integer('file_size'),
    version: integer('version').notNull().default(1),
    submittedAt: text('submitted_at').notNull(),
  },
  (t) => [index('sub_hw_id_idx').on(t.homeworkId), index('sub_user_id_idx').on(t.userId)],
);

export const resourceFolders = sqliteTable(
  'resource_folders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    classId: integer('class_id').notNull(),
    name: text('name', { length: 128 }).notNull(),
    parentId: integer('parent_id'),
    createdBy: integer('created_by').notNull(),
    createdAt: text('created_at').notNull(),
    isPublic: integer('is_public').notNull().default(0),
  },
  (t) => [
    index('rf_class_id_idx').on(t.classId),
    index('rf_parent_id_idx').on(t.parentId),
    index('rf_created_by_idx').on(t.createdBy),
  ],
);

export const resourceFiles = sqliteTable(
  'resource_files',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    folderId: integer('folder_id').notNull(),
    classId: integer('class_id').notNull(),
    name: text('name', { length: 256 }).notNull(),
    fileUrl: text('file_url', { length: 512 }).notNull(),
    fileSize: integer('file_size'),
    fileType: text('file_type', { length: 64 }),
    uploadedBy: integer('uploaded_by').notNull(),
    createdAt: text('created_at').notNull(),
    downloadCount: integer('download_count').notNull().default(0),
  },
  (t) => [
    index('rf_file_folder_id_idx').on(t.folderId),
    index('rf_file_class_id_idx').on(t.classId),
    index('rf_file_uploaded_by_idx').on(t.uploadedBy),
  ],
);

export const votes = sqliteTable(
  'votes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    classId: integer('class_id').notNull(),
    title: text('title', { length: 256 }).notNull(),
    description: text('description'),
    type: text('type', { length: 20 }).notNull(),
    anonymous: integer('anonymous').notNull().default(0),
    options: text('options').notNull(),
    deadline: text('deadline'),
    createdBy: integer('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('vote_class_id_idx').on(t.classId), index('vote_created_by_idx').on(t.createdBy)],
);

export const voteRecords = sqliteTable(
  'vote_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    voteId: integer('vote_id').notNull(),
    userId: integer('user_id').notNull(),
    optionIndexes: text('option_indexes').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('vr_vote_user_unique').on(t.voteId, t.userId),
    index('vr_vote_id_idx').on(t.voteId),
    index('vr_user_id_idx').on(t.userId),
  ],
);

export const notifications = sqliteTable(
  'notifications',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    classId: integer('class_id').notNull(),
    title: text('title', { length: 256 }).notNull(),
    content: text('content'),
    createdBy: integer('created_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('nt_class_id_idx').on(t.classId), index('nt_created_by_idx').on(t.createdBy)],
);

export const notificationReads = sqliteTable(
  'notification_reads',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    notificationId: integer('notification_id').notNull(),
    userId: integer('user_id').notNull(),
    readAt: text('read_at').notNull(),
  },
  (t) => [
    uniqueIndex('nr_notification_user_unique').on(t.notificationId, t.userId),
    index('nr_notification_id_idx').on(t.notificationId),
    index('nr_user_id_idx').on(t.userId),
  ],
);

export type User = typeof users.$inferSelect;
export type Class = typeof classes.$inferSelect;
export type ClassMember = typeof classMembers.$inferSelect;
export type Homework = typeof homework.$inferSelect;
export type Submission = typeof submissions.$inferSelect;
export type ResourceFolder = typeof resourceFolders.$inferSelect;
export type ResourceFile = typeof resourceFiles.$inferSelect;
export type Vote = typeof votes.$inferSelect;
export type VoteRecord = typeof voteRecords.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type NotificationRead = typeof notificationReads.$inferSelect;
