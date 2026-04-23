import mongoose from 'mongoose';

const ruleSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  target: { type: String, enum: ['user', 'bet'], default: 'user' },
  conditions: [{
    field: String,
    operator: { type: String, enum: ['gt', 'lt', 'eq', 'contains', 'gte', 'lte', 'increasing', 'decreasing'] },
    value: mongoose.Schema.Types.Mixed,
    timeframe: { type: String, enum: ['current', '1h', '24h', '7d', '30d'], default: 'current' }
  }],
  action: { type: String, enum: ['flag', 'block', 'limit', 'alert'], default: 'flag' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

const Rule = mongoose.model('Rule', ruleSchema);

export default Rule;
