import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ScoreModel, type ControlKey, type IScore, type StageKey, type VehicleKey } from './models/Score.ts';

let mongoConnected = false;

const memoryScores: IScore[] = [];

export async function connectDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    mongoConnected = true;
    return true;
  } catch (err) {
    mongoConnected = false;
    console.warn('MongoDB unavailable; falling back to in-memory leaderboard store.');
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export interface CreateScoreInput {
  playerName: string;
  stage: StageKey;
  vehicle: VehicleKey;
  distance: number;
  coins: number;
  flips: number;
  controlMode: ControlKey;
}

export async function listTopScores(stage?: StageKey, limit = 20): Promise<IScore[]> {
  const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 50);

  if (isMongoConnected()) {
    const query: { stage?: StageKey } = {};
    if (stage) {
      query.stage = stage;
    }
    const docs = await ScoreModel.find(query)
      .sort({ distance: -1, createdAt: -1 })
      .limit(safeLimit)
      .lean();

    return docs.map((doc) => ({
      id: String(doc._id),
      playerName: doc.playerName,
      stage: doc.stage,
      vehicle: doc.vehicle,
      distance: doc.distance,
      coins: doc.coins,
      flips: doc.flips,
      controlMode: doc.controlMode,
      createdAt: doc.createdAt,
    }));
  }

  return memoryScores
    .filter((entry) => (!stage ? true : entry.stage === stage))
    .sort((a, b) => b.distance - a.distance || b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, safeLimit);
}

export async function saveScore(input: CreateScoreInput): Promise<IScore> {
  if (isMongoConnected()) {
    const created = await ScoreModel.create({
      playerName: input.playerName,
      stage: input.stage,
      vehicle: input.vehicle,
      distance: input.distance,
      coins: input.coins,
      flips: input.flips,
      controlMode: input.controlMode,
    });

    return {
      id: String(created._id),
      playerName: created.playerName,
      stage: created.stage,
      vehicle: created.vehicle,
      distance: created.distance,
      coins: created.coins,
      flips: created.flips,
      controlMode: created.controlMode,
      createdAt: created.createdAt,
    };
  }

  const record: IScore = {
    id: crypto.randomUUID(),
    playerName: input.playerName,
    stage: input.stage,
    vehicle: input.vehicle,
    distance: input.distance,
    coins: input.coins,
    flips: input.flips,
    controlMode: input.controlMode,
    createdAt: new Date(),
  };

  memoryScores.push(record);
  if (memoryScores.length > 500) {
    memoryScores.sort((a, b) => b.distance - a.distance);
    memoryScores.length = 500;
  }

  return record;
}

export async function getLeaderboardStats(): Promise<{
  totalRuns: number;
  bestDistance: number;
  totalCoins: number;
  totalFlips: number;
}> {
  if (isMongoConnected()) {
    const [agg] = await ScoreModel.aggregate([
      {
        $group: {
          _id: null,
          totalRuns: { $sum: 1 },
          bestDistance: { $max: '$distance' },
          totalCoins: { $sum: '$coins' },
          totalFlips: { $sum: '$flips' },
        },
      },
    ]);

    if (!agg) {
      return { totalRuns: 0, bestDistance: 0, totalCoins: 0, totalFlips: 0 };
    }

    return {
      totalRuns: Number(agg.totalRuns) || 0,
      bestDistance: Number(agg.bestDistance) || 0,
      totalCoins: Number(agg.totalCoins) || 0,
      totalFlips: Number(agg.totalFlips) || 0,
    };
  }

  return memoryScores.reduce(
    (acc, item) => ({
      totalRuns: acc.totalRuns + 1,
      bestDistance: Math.max(acc.bestDistance, item.distance),
      totalCoins: acc.totalCoins + item.coins,
      totalFlips: acc.totalFlips + item.flips,
    }),
    { totalRuns: 0, bestDistance: 0, totalCoins: 0, totalFlips: 0 }
  );
}
