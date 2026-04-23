import mongoose from 'mongoose';

const userAggregateSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  totalPl: { type: Number, default: 0 }, // Profit/Loss (Ground truth)
  totalStake: { type: Number, default: 0 },
  totalLiability: { type: Number, default: 0 },
  platformNet: { type: Number, default: 0 }, // net platform profit/loss
  betfairCost: { type: Number, default: 0 },
  layerCost: { type: Number, default: 0 },
  betCount: { type: Number, default: 0 },
  winCount: { type: Number, default: 0 },
  lossCount: { type: Number, default: 0 },
  winRate: { type: Number, default: 0 },
  roi: { type: Number, default: 0 },
  riskScore: { type: Number, default: 0, index: true },
  behaviorProfile: { type: String, default: 'UNKNOWN' },
  dimensions: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
  lastSeen: { type: Date, default: Date.now }
}, { timestamps: true });

userAggregateSchema.index({ totalProfit: -1 });
userAggregateSchema.index({ roi: -1 });

const UserAggregate = mongoose.model('UserAggregate', userAggregateSchema);

export default UserAggregate;
