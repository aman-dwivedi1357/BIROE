import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { SportSettleBet } from '../models/main-betting-server-db-models.js';
import UserAggregate from '../models/UserAggregate.js';

dotenv.config();

const userId = process.argv[2];

if (!userId) {
  console.error('Please provide a userId: node sync-user.js <userId>');
  process.exit(1);
}

async function syncUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/betting-intelligence');
    console.log(`Syncing data for user: ${userId}`);

    // Convert string ID to ObjectId for matching against SportSettleBet
    const userObjectId = new mongoose.Types.ObjectId(userId);

    const agg = await SportSettleBet.aggregate([
      { $match: { userId: userObjectId } },
      {
        $addFields: {
          currencyVal: { $toDouble: { $ifNull: ["$currency.value", "1"] } }
        }
      },
      {
        $addFields: {
          stakeINR: { $divide: [{ $toDouble: { $ifNull: ["$stake", 0] } }, "$currencyVal"] },
          plINR: { $divide: [{ $toDouble: { $ifNull: ["$pl", 0] } }, "$currencyVal"] }
        }
      },
      {
        $group: {
          _id: "$userId",
          totalPl: { $sum: "$plINR" },
          totalStake: { $sum: "$stakeINR" },
          betCount: { $sum: 1 },
          winCount: { $sum: { $cond: [{ $gt: ["$plINR", 0] }, 1, 0] } },
          lossCount: { $sum: { $cond: [{ $lt: ["$plINR", 0] }, 1, 0] } }
        }
      }
    ]);

    if (agg.length === 0) {
      console.log(`❌ No bets found in SportSettleBet for ObjectId: ${userId}`);
      process.exit(0);
    }

    const data = agg[0];
    const winRate = data.betCount > 0 ? (data.winCount / data.betCount) : 0;
    const roi = data.totalStake > 0 ? (data.totalPl / data.totalStake) : 0;

    await UserAggregate.findOneAndUpdate(
      { userId }, // Keep as string for UserAggregate
      {
        $set: {
          totalPl: data.totalPl,
          totalStake: data.totalStake,
          betCount: data.betCount,
          winCount: data.winCount,
          lossCount: data.lossCount,
          winRate,
          roi,
          lastSeen: new Date()
        }
      },
      { upsert: true }
    );

    console.log('✅ UserAggregate synced successfully:');
    console.log({
      totalPl: data.totalPl.toFixed(2),
      totalStake: data.totalStake.toFixed(2),
      betCount: data.betCount,
      winRate: (winRate * 100).toFixed(2) + '%',
      roi: (roi * 100).toFixed(2) + '%'
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Sync failed:', error.message);
    process.exit(1);
  }
}

syncUser();
