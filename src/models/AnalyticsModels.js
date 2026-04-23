import mongoose from 'mongoose';

const { Schema } = mongoose;

const commonMetrics = {
  pl: { type: Number, default: 0 },
  betCount: { type: Number, default: 0 },
  winCount: { type: Number, default: 0 },
  lossCount: { type: Number, default: 0 },
  backCount: { type: Number, default: 0 },
  layCount: { type: Number, default: 0 },
  totalStake: { type: Number, default: 0 },
  totalLiability: { type: Number, default: 0 },
  betfairCost: { type: Number, default: 0 },
  layerCost: { type: Number, default: 0 }
};

// 1. Market Level
const marketAnalyticsSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  marketId: { type: Schema.Types.ObjectId, ref: 'MarketSettled', index: true },
  marketName: { type: String },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event' },
  leagueId: { type: Schema.Types.ObjectId, ref: 'League' },
  sportId: { type: Schema.Types.ObjectId, ref: 'Sports' },
  ...commonMetrics
}, { timestamps: true });

marketAnalyticsSchema.index({ userId: 1, marketId: 1 }, { unique: true });

// 2. Event Level
const eventAnalyticsSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', index: true },
  sportId: { type: Schema.Types.ObjectId, ref: 'Sports' },
  leagueId: { type: Schema.Types.ObjectId, ref: 'League' },
  ...commonMetrics
}, { timestamps: true });

eventAnalyticsSchema.index({ userId: 1, eventId: 1 }, { unique: true });

// 3. League Level
const leagueAnalyticsSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  leagueId: { type: Schema.Types.ObjectId, ref: 'League', index: true },
  sportId: { type: Schema.Types.ObjectId, ref: 'Sports' },
  ...commonMetrics
}, { timestamps: true });

leagueAnalyticsSchema.index({ userId: 1, leagueId: 1 }, { unique: true });

// 4. Sport Level
const sportAnalyticsSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  sportId: { type: Schema.Types.ObjectId, ref: 'Sports', index: true },
  ...commonMetrics
}, { timestamps: true });

sportAnalyticsSchema.index({ userId: 1, sportId: 1 }, { unique: true });

// 5. Timeframe Level
const timeframeAnalyticsSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  timeframe: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'], index: true },
  timestamp: { type: Date, index: true }, // Start of day, week, etc.
  ...commonMetrics
}, { timestamps: true });

timeframeAnalyticsSchema.index({ userId: 1, timeframe: 1, timestamp: 1 }, { unique: true });

export const MarketAnalytics = mongoose.model('MarketAnalytics', marketAnalyticsSchema);
export const EventAnalytics = mongoose.model('EventAnalytics', eventAnalyticsSchema);
export const LeagueAnalytics = mongoose.model('LeagueAnalytics', leagueAnalyticsSchema);
export const SportAnalytics = mongoose.model('SportAnalytics', sportAnalyticsSchema);
export const TimeFrameAnalytics = mongoose.model('TimeFrameAnalytics', timeframeAnalyticsSchema);
