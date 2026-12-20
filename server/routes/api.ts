import { Router, type Request, type Response } from 'express';
import {
  getLeaderboardStats,
  isMongoConnected,
  listTopScores,
  saveScore,
} from '../db.ts';
import type { ControlKey, StageKey, VehicleKey } from '../models/Score.ts';

const VALID_STAGES: ReadonlySet<string> = new Set([
  'countryside', 'desert', 'arctic', 'moon', 'candy', 'volcano', 'synthwave', 'bamboo',
  'beach', 'autumn', 'mars', 'clouds', 'crystal', 'jungle', 'sunset', 'haunted', 'toybox', 'galaxy',
]);
const VALID_VEHICLES: ReadonlySet<string> = new Set([
  'jeep', 'canyon', 'safari', 'mud', 'summit', 'buggy', 'dakar', 'viper', 'baja', 'shark',
  'bike', 'mxpro', 'scrambler', 'quad', 'chopper', 'monster', 'crusher', 'dozer', 'quarry', 'logger',
  'drift', 'hatch', 'formula', 'police', 'rover', 'cyber', 'mars', 'rainbow',
]);
const VALID_CONTROLS: ReadonlySet<string> = new Set(['gesture', 'keyboard']);

export const apiRouter = Router();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 28);
}

function parseBoundedInt(raw: unknown, min: number, max: number): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return null;
  }
  const rounded = Math.round(raw);
  if (rounded < min || rounded > max) {
    return null;
  }
  return rounded;
}

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    storage: isMongoConnected() ? 'mongodb' : 'memory',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/stats', async (_req: Request, res: Response) => {
  try {
    const stats = await getLeaderboardStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Unable to load leaderboard statistics.' });
  }
});

apiRouter.get('/scores', async (req: Request, res: Response) => {
  try {
    let stage: StageKey | undefined;
    if (typeof req.query.stage === 'string' && req.query.stage !== 'all') {
      if (!VALID_STAGES.has(req.query.stage)) {
        res.status(400).json({ error: 'Invalid stage filter.' });
        return;
      }
      stage = req.query.stage as StageKey;
    }

    let limit = 20;
    if (typeof req.query.limit === 'string') {
      const parsed = Number.parseInt(req.query.limit, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        limit = Math.min(parsed, 50);
      }
    }

    const scores = await listTopScores(stage, limit);
    res.json({ scores });
  } catch (err) {
    res.status(500).json({ error: 'Unable to load leaderboard scores.' });
  }
});

apiRouter.post('/scores', async (req: Request, res: Response) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Invalid score payload.' });
      return;
    }

    const playerName = sanitizeName(body.playerName);
    if (!playerName) {
      res.status(400).json({ error: 'Player name is required.' });
      return;
    }

    if (typeof body.stage !== 'string' || !VALID_STAGES.has(body.stage)) {
      res.status(400).json({ error: 'Invalid stage value.' });
      return;
    }

    if (typeof body.vehicle !== 'string' || !VALID_VEHICLES.has(body.vehicle)) {
      res.status(400).json({ error: 'Invalid vehicle value.' });
      return;
    }

    const controlModeRaw = typeof body.controlMode === 'string' ? body.controlMode : 'gesture';
    if (!VALID_CONTROLS.has(controlModeRaw)) {
      res.status(400).json({ error: 'Invalid control mode value.' });
      return;
    }

    const distance = parseBoundedInt(body.distance, 0, 100000);
    const coins = parseBoundedInt(body.coins, 0, 500000);
    const flips = parseBoundedInt(body.flips, 0, 1000);

    if (distance === null || coins === null || flips === null) {
      res.status(400).json({ error: 'Score numbers must be valid non-negative integers.' });
      return;
    }

    const saved = await saveScore({
      playerName,
      stage: body.stage as StageKey,
      vehicle: body.vehicle as VehicleKey,
      distance,
      coins,
      flips,
      controlMode: controlModeRaw as ControlKey,
    });

    res.status(201).json({ score: saved });
  } catch (err) {
    res.status(500).json({ error: 'Unable to save score.' });
  }
});
