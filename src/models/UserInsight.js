import mongoose from 'mongoose';

const userInsightSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  type: { type: String, required: true }, // e.g., 'risk_pattern', 'whale_activity'
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'low' },
  details: { type: mongoose.Schema.Types.Mixed },
  ruleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rule' },
  resolved: { type: Boolean, default: false }
}, { timestamps: true });

const UserInsight = mongoose.model('UserInsight', userInsightSchema);

export default UserInsight;
