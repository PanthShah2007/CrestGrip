import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type StageKey = string;
export type VehicleKey = string;
export type ControlKey = 'gesture' | 'keyboard';

export interface IScore {
  id: string;
  playerName: string;
  stage: StageKey;
  vehicle: VehicleKey;
  distance: number;
  coins: number;
  flips: number;
  controlMode: ControlKey;
  createdAt: Date;
}

export interface IScoreDocument extends Document {
  playerName: string;
  stage: StageKey;
  vehicle: VehicleKey;
  distance: number;
  coins: number;
  flips: number;
  controlMode: ControlKey;
  createdAt: Date;
}

const scoreSchema = new Schema<IScoreDocument>(
  {
    playerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 28,
    },
    stage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 24,
      index: true,
    },
    vehicle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 24,
    },
    distance: {
      type: Number,
      required: true,
      min: 0,
      max: 100000,
    },
    coins: {
      type: Number,
      required: true,
      min: 0,
      max: 500000,
    },
    flips: {
      type: Number,
      required: true,
      min: 0,
      max: 1000,
    },
    controlMode: {
      type: String,
      required: true,
      enum: ['gesture', 'keyboard'],
      default: 'gesture',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

scoreSchema.index({ stage: 1, distance: -1 });
scoreSchema.index({ distance: -1, createdAt: -1 });

export const ScoreModel: Model<IScoreDocument> =
  mongoose.models.Score || mongoose.model<IScoreDocument>('Score', scoreSchema);
