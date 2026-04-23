import { User, MarketSettled, Market } from '../../models/main-betting-server-db-models.js';
import { 
  MarketAnalytics, 
  EventAnalytics, 
  LeagueAnalytics, 
  SportAnalytics, 
  TimeFrameAnalytics 
} from '../../models/AnalyticsModels.js';
import UserAggregate from '../../models/UserAggregate.js';
import { calculateMetrics } from '../metrics/metricsCalculator.js';
import logger from '../../config/logger.js';
import RuleEvaluator from '../rules/ruleEvaluator.js';

/**
 * Processes a batch of events and incrementally updates hierarchical analytics
 */
export const processBatch = async (batch) => {
  const normalizedEvents = calculateMetrics(batch);
  
  // Extract unique user IDs and fetch them in bulk for performance
  const uniqueUserIds = [...new Set(normalizedEvents.map(e => e.userId).filter(Boolean))];
  const userMap = {};
  if (uniqueUserIds.length > 0) {
    const users = await User.find({ _id: { $in: uniqueUserIds } });
    users.forEach(u => { userMap[u._id.toString()] = u; });
  }

  for (const event of normalizedEvents) {
    if (event._topic !== 'bet-events') continue;

    try {
      const { userId, marketId, eventId, leagueId, sportId, stakeINR, plINR, liabilityINR, betfairCostINR, selectionType } = event;

      // 1. Role Check (Role 7 only)
      const userInfo = userMap[userId?.toString()];
      if (!userInfo || userInfo.role !== 7) {
        continue;
      }

      // 2. Resolve Market Name if missing
      let marketInfo = await MarketSettled.findById(marketId);
      if (!marketInfo) {
        const primaryMarket = await Market.findById(marketId);
        if (primaryMarket?.marketId) {
          marketInfo = await MarketSettled.findOne({ marketId: primaryMarket.marketId });
        }
      }
      const marketName = marketInfo?.marketName || 'Unknown Market';

      // 3. Calculate Layer Cost
      const sportShare = userInfo.sportShares || 0;
      const layerCostINR = (plINR * sportShare) / 100;

      // 4. Atomic Incremental Updates
      const updateData = {
        $inc: {
          pl: plINR,
          totalStake: stakeINR,
          totalLiability: liabilityINR,
          betfairCost: betfairCostINR,
          layerCost: layerCostINR,
          betCount: 1,
          winCount: plINR > 0 ? 1 : 0,
          lossCount: plINR < 0 ? 1 : 0,
          backCount: selectionType === 'back' ? 1 : 0,
          layCount: selectionType === 'lay' ? 1 : 0,
        },
        $set: { marketName, sportId, leagueId, eventId }
      };

      // Hierarchical updates
      await MarketAnalytics.findOneAndUpdate({ userId, marketId }, updateData, { upsert: true });
      await EventAnalytics.findOneAndUpdate({ userId, eventId }, updateData, { upsert: true });
      await LeagueAnalytics.findOneAndUpdate({ userId, leagueId }, updateData, { upsert: true });
      await SportAnalytics.findOneAndUpdate({ userId, sportId }, updateData, { upsert: true });

      // Timeframe updates (Daily, Monthly, Yearly)
      const date = new Date(event.createdAt);
      
      const tfConfigs = [
        { timeframe: 'daily', timestamp: new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())) },
        { timeframe: 'weekly', timestamp: getStartOfWeek(date) },
        { timeframe: 'monthly', timestamp: new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)) },
        { timeframe: 'yearly', timestamp: new Date(Date.UTC(date.getUTCFullYear(), 0, 1)) }
      ];

      for (const tf of tfConfigs) {
        await TimeFrameAnalytics.findOneAndUpdate(
          { userId, timeframe: tf.timeframe, timestamp: tf.timestamp },
          updateData,
          { upsert: true }
        );
      }

      // 5. Update Legacy UserAggregate for Rule Engine
      const userUpdate = await UserAggregate.findOneAndUpdate(
        { userId },
        {
          $inc: {
            totalPl: plINR,
            totalStake: stakeINR,
            totalLiability: liabilityINR,
            betfairCost: betfairCostINR,
            layerCost: layerCostINR,
            betCount: 1,
            winCount: plINR > 0 ? 1 : 0,
            lossCount: plINR < 0 ? 1 : 0
          },
          $set: { lastSeen: new Date() }
        },
        { upsert: true, new: true }
      );

      // Trigger advanced Rule Engine (L3)
      await RuleEvaluator.evaluate(userId);

    } catch (error) {
      logger.error(`Error processing real-time event for user ${event.userId}: ${error.message}`);
    }
  }

  logger.info(`Aggregation: Processed batch of ${normalizedEvents.length} events`);
};

/**
 * Utility to get start of week (Monday)
 */
function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

