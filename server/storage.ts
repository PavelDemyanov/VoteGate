import { 
  polls, 
  pollOptions, 
  ballots, 
  ballotChoices,
  users,
  type User, 
  type InsertUser,
  type Poll,
  type InsertPoll,
  type PollOption,
  type InsertPollOption,
  type Ballot,
  type InsertBallot,
  type BallotChoice,
  type InsertBallotChoice,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, inArray } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { sql } from "drizzle-orm";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Poll methods
  getPolls(): Promise<Poll[]>;
  getPoll(id: string): Promise<Poll | undefined>;
  createPoll(poll: InsertPoll): Promise<Poll>;
  updatePoll(id: string, poll: Partial<InsertPoll>): Promise<Poll>;
  
  // Poll options methods
  getPollOptions(pollId: string): Promise<PollOption[]>;
  createPollOption(option: InsertPollOption): Promise<PollOption>;
  updatePollOption(id: string, option: Partial<InsertPollOption>): Promise<PollOption>;
  deletePollOption(id: string): Promise<void>;
  
  // Ballot methods
  getBallots(pollId: string): Promise<Ballot[]>;
  getBallotByParkingSpace(pollId: string, parkingSpace: number): Promise<Ballot | undefined>;
  createBallot(ballot: InsertBallot): Promise<Ballot>;
  
  // Ballot choice methods
  createBallotChoice(choice: InsertBallotChoice): Promise<BallotChoice>;
  getBallotChoices(ballotId: string): Promise<BallotChoice[]>;
  
  // Results methods
  getPollResults(pollId: string): Promise<{
    totalBallots: number;
    optionCounts: Array<{ optionId: string; count: number; text: string }>;
  }>;
  
  sessionStore: any;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getPolls(): Promise<Poll[]> {
    return await db.select().from(polls).orderBy(desc(polls.createdAt));
  }

  async getPoll(id: string): Promise<Poll | undefined> {
    const [poll] = await db.select().from(polls).where(eq(polls.id, id));
    return poll || undefined;
  }

  async createPoll(insertPoll: InsertPoll): Promise<Poll> {
    const [poll] = await db
      .insert(polls)
      .values(insertPoll)
      .returning();
    return poll;
  }

  async updatePoll(id: string, updatePoll: Partial<InsertPoll>): Promise<Poll> {
    const [poll] = await db
      .update(polls)
      .set({ ...updatePoll, updatedAt: new Date() })
      .where(eq(polls.id, id))
      .returning();
    return poll;
  }

  async getPollOptions(pollId: string): Promise<PollOption[]> {
    return await db
      .select()
      .from(pollOptions)
      .where(eq(pollOptions.pollId, pollId))
      .orderBy(asc(pollOptions.order));
  }

  async createPollOption(insertOption: InsertPollOption): Promise<PollOption> {
    const [option] = await db
      .insert(pollOptions)
      .values(insertOption)
      .returning();
    return option;
  }

  async updatePollOption(id: string, updateOption: Partial<InsertPollOption>): Promise<PollOption> {
    const [option] = await db
      .update(pollOptions)
      .set(updateOption)
      .where(eq(pollOptions.id, id))
      .returning();
    return option;
  }

  async deletePollOption(id: string): Promise<void> {
    await db.delete(pollOptions).where(eq(pollOptions.id, id));
  }

  async getBallots(pollId: string): Promise<Ballot[]> {
    return await db
      .select()
      .from(ballots)
      .where(eq(ballots.pollId, pollId))
      .orderBy(desc(ballots.submittedAt));
  }

  async getBallotByParkingSpace(pollId: string, parkingSpace: number): Promise<Ballot | undefined> {
    const [ballot] = await db
      .select()
      .from(ballots)
      .where(and(eq(ballots.pollId, pollId), eq(ballots.parkingSpace, parkingSpace)));
    return ballot || undefined;
  }

  async createBallot(insertBallot: InsertBallot): Promise<Ballot> {
    const [ballot] = await db
      .insert(ballots)
      .values(insertBallot)
      .returning();
    return ballot;
  }

  async createBallotChoice(insertChoice: InsertBallotChoice): Promise<BallotChoice> {
    const [choice] = await db
      .insert(ballotChoices)
      .values(insertChoice)
      .returning();
    return choice;
  }

  async getBallotChoices(ballotId: string): Promise<BallotChoice[]> {
    return await db
      .select()
      .from(ballotChoices)
      .where(eq(ballotChoices.ballotId, ballotId));
  }

  async getPollResults(pollId: string): Promise<{
    totalBallots: number;
    optionCounts: Array<{ optionId: string; count: number; text: string }>;
  }> {
    const pollBallots = await this.getBallots(pollId);
    const totalBallots = pollBallots.length;

    const optionCounts = await db
      .select({
        optionId: ballotChoices.optionId,
        count: sql<number>`count(*)::int`,
        text: pollOptions.text,
      })
      .from(ballotChoices)
      .innerJoin(ballots, eq(ballotChoices.ballotId, ballots.id))
      .innerJoin(pollOptions, eq(ballotChoices.optionId, pollOptions.id))
      .where(eq(ballots.pollId, pollId))
      .groupBy(ballotChoices.optionId, pollOptions.text);

    return {
      totalBallots,
      optionCounts,
    };
  }
}

export const storage = new DatabaseStorage();
