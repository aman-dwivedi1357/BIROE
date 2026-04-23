import mongoose from 'mongoose';

const financialFlowSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  transactionType: { type: String, enum: ['deposit', 'withdrawal', 'bonus', 'refund', 'chargeback'], required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'accepted' },
  platformNetImpact: { type: Number, default: 0 }, // Positive for platform revenue
  metadata: { type: Map, of: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now, index: true }
}, { timestamps: true });

const FinancialFlow = mongoose.model('FinancialFlow', financialFlowSchema);

export default FinancialFlow;
