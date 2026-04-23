import mongoose from 'mongoose';

const timeframeAggregateSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  timeframe: { type: String, enum: ['1h', '24h', '7d', '30d'], required: true, index: true },
  startTime: { type: Date, required: true, index: true },
  endTime: { type: Date, required: true },
  metrics: {
    totalPl: { type: Number, default: 0 },
    totalStake: { type: Number, default: 0 },
    totalLiability: { type: Number, default: 0 },
    betCount: { type: Number, default: 0 },
    winCount: { type: Number, default: 0 },
    lossCount: { type: Number, default: 0 },
    roi: { type: Number, default: 0 },
  },
  dimensions: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

// Index for trend querying
timeframeAggregateSchema.index({ userId: 1, timeframe: 1, startTime: -1 });

const TimeFrameAggregate = mongoose.model('TimeFrameAggregate', timeframeAggregateSchema);

export default TimeFrameAggregate;
