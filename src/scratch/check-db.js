import mongoose from 'mongoose';
import RuleExecution from '../models/RuleExecution.js';
import dotenv from 'dotenv';

dotenv.config();

async function checkLatest() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/betting-intelligence');
  const latest = await RuleExecution.findOne({}).sort({ createdAt: -1 });
  
  if (!latest) {
    console.log('No execution records found.');
  } else {
    console.log('--- LATEST RULE EXECUTION ---');
    console.log(`User ID: ${latest.userId}`);
    console.log(`Created At: ${latest.createdAt}`);
    console.log(`Performance Insight: ${latest.performanceInsight}`);
    console.log(`Behavioral Insight: ${latest.behavioralInsight}`);
    console.log('----------------------------');
  }
  
  await mongoose.connection.close();
}

checkLatest().catch(console.error);
