import mongoose from 'mongoose';

const ruleMatchSchema = new mongoose.Schema({
  ruleId: { type: String, required: true },
  ruleName: { type: String, required: true },
  category: { type: String, enum: ['performance', 'behavioral'] },
  type: { type: String },
  impact: {
    riskScore: { type: Number, default: 0 },
    betfairAdjustment: { type: Number, default: 0 }
  },
  explanation: { type: String },
  triggeredAt: { type: Date, default: Date.now }
});

const ruleExecutionSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  matchedRules: [ruleMatchSchema],
  totalRiskScore: { type: Number, default: 0 },
  totalBetfairAdjustment: { type: Number, default: 0 },
  performanceInsight: { type: String },
  behavioralInsight: { type: String },
  oldBetfairPercentage: { type: Number },
  newBetfairPercentage: { type: Number },
  status: { type: String, enum: ['PROCESSED', 'AI_PENDING', 'ALERT_SENT'], default: 'PROCESSED' },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for quick retrieval of recent history for AI analysis
ruleExecutionSchema.index({ userId: 1, timestamp: -1 });

const RuleExecution = mongoose.model('RuleExecution', ruleExecutionSchema);

export default RuleExecution;
