import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, json } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ["admin", "user"] }).notNull().default("admin"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const polls = pgTable("polls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  welcomeText: text("welcome_text"),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  countingMode: text("counting_mode", { enum: ["per_space", "per_owner"] }).notNull().default("per_space"),
  allowedRanges: json("allowed_ranges").$type<Array<{from: number, to: number}>>().notNull().default([]),
  allowedSpaces: json("allowed_spaces").$type<number[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const pollOptions = pgTable("poll_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pollId: varchar("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  description: text("description"),
  isNullifying: boolean("is_nullifying").notNull().default(false),
  order: integer("order").notNull(),
});

export const ballots = pgTable("ballots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pollId: varchar("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
  lastName: text("last_name").notNull(),
  firstName: text("first_name").notNull(),
  middleName: text("middle_name"),
  phone: text("phone").notNull(),
  parkingSpace: integer("parking_space").notNull(),
  isPublic: boolean("is_public").notNull().default(true),
  accessCode: varchar("access_code", { length: 12 }).notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow(),
});

export const ballotChoices = pgTable("ballot_choices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ballotId: varchar("ballot_id").notNull().references(() => ballots.id, { onDelete: "cascade" }),
  optionId: varchar("option_id").notNull().references(() => pollOptions.id, { onDelete: "cascade" }),
});

export const auditLog = pgTable("audit_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // "create_poll", "update_poll", "delete_poll", "create_option", etc.
  entityType: text("entity_type").notNull(), // "poll", "poll_option", "user", etc.
  entityId: varchar("entity_id"), // ID of the affected entity
  oldValues: json("old_values"), // Previous state for updates/deletes
  newValues: json("new_values"), // New state for creates/updates
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const session = pgTable("session", {
  sid: varchar("sid").primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire").notNull(),
});

// Relations
export const pollsRelations = relations(polls, ({ many }) => ({
  options: many(pollOptions),
  ballots: many(ballots),
}));

export const pollOptionsRelations = relations(pollOptions, ({ one, many }) => ({
  poll: one(polls, { fields: [pollOptions.pollId], references: [polls.id] }),
  ballotChoices: many(ballotChoices),
}));

export const ballotsRelations = relations(ballots, ({ one, many }) => ({
  poll: one(polls, { fields: [ballots.pollId], references: [polls.id] }),
  choices: many(ballotChoices),
}));

export const ballotChoicesRelations = relations(ballotChoices, ({ one }) => ({
  ballot: one(ballots, { fields: [ballotChoices.ballotId], references: [ballots.id] }),
  option: one(pollOptions, { fields: [ballotChoices.optionId], references: [pollOptions.id] }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  user: one(users, { fields: [auditLog.userId], references: [users.id] }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  auditLogs: many(auditLog),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertPollSchema = createInsertSchema(polls).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  startAt: z.string().transform((str) => new Date(str)),
  endAt: z.string().transform((str) => new Date(str)),
  options: z.array(z.object({
    id: z.string().optional(),
    text: z.string().min(1, "Текст варианта обязателен"),
    description: z.string().optional(),
    isNullifying: z.boolean().default(false),
    order: z.number(),
  })).min(1, "Голосование должно иметь минимум один вариант ответа"),
});

export const insertPollOptionSchema = createInsertSchema(pollOptions).omit({
  id: true,
});

export const insertBallotSchema = createInsertSchema(ballots).omit({
  id: true,
  submittedAt: true,
  accessCode: true, // Will be generated automatically
}).extend({
  isPublic: z.boolean().default(true),
});

export const insertBallotChoiceSchema = createInsertSchema(ballotChoices).omit({
  id: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLog).omit({
  id: true,
  createdAt: true,
});

// Validation schema for registration (first step)
export const registrationDataSchema = z.object({
  lastName: z.string().min(1, "Фамилия обязательна"),
  firstName: z.string().min(1, "Имя обязательно"),
  middleName: z.string().optional(),
  phone: z.string()
    .transform((phone) => {
      // Normalize the phone number to +7XXXXXXXXXX format
      const cleaned = phone.replace(/\D/g, '');
      if (cleaned.startsWith('8') && cleaned.length === 11) {
        return '+7' + cleaned.slice(1);
      }
      if (cleaned.startsWith('7') && cleaned.length === 11) {
        return '+' + cleaned;
      }
      if (cleaned.length === 10) {
        return '+7' + cleaned;
      }
      return phone;
    })
    .refine((phone) => /^\+7\d{10}$/.test(phone), {
      message: "Некорректный номер телефона"
    }),
  parkingSpaces: z.array(z.number().min(1)).min(1, "Укажите хотя бы одно машиноместо"),
});

// Validation schema for voting (complete data)
export const votingDataSchema = registrationDataSchema.extend({
  selectedOptions: z.array(z.string()).min(1, "Выберите хотя бы один вариант"),
  isPublic: z.boolean().default(true),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Poll = typeof polls.$inferSelect;
export type InsertPoll = z.infer<typeof insertPollSchema>;
export type PollOption = typeof pollOptions.$inferSelect;
export type InsertPollOption = z.infer<typeof insertPollOptionSchema>;
export type Ballot = typeof ballots.$inferSelect;
export type InsertBallot = z.infer<typeof insertBallotSchema>;
export type BallotChoice = typeof ballotChoices.$inferSelect;
export type InsertBallotChoice = z.infer<typeof insertBallotChoiceSchema>;
export type AuditLog = typeof auditLog.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type RegistrationData = z.infer<typeof registrationDataSchema>;
export type VotingData = z.infer<typeof votingDataSchema>;
