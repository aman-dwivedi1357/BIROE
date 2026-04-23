import { SportSettleBet, MarketSettled, User } from '../models/main-betting-server-db-models.js';
import { 
  MarketAnalytics, 
  EventAnalytics, 
  LeagueAnalytics, 
  SportAnalytics, 
  TimeFrameAnalytics 
} from '../models/AnalyticsModels.js';
import logger from '../config/logger.js';
import UserAggregate from '../models/UserAggregate.js';

/**
 * Historical Aggregator Service
 * Performs batch aggregation of sportsettlebets.
 */
export const runHistoricalAggregation = async () => {
  try {
    console.info('>>> HISTORICAL AGGREGATION STARTED <<<');
    logger.info('Starting Historical Aggregation...');

    // 1. Market Level Aggregation
    // Fetch all user IDs with role 7 to filter at the start for performance
    const role7Users = await User.find({ role: 7 }, '_id');
    const role7UserIds = role7Users.map(u => u._id);

    if (role7UserIds.length === 0) {
      logger.warn('No users with role 7 found. Aggregation skipped.');
      return;
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const marketAggregates = await SportSettleBet.aggregate([
      { $match: { userId: { $in: role7UserIds }, } },
      {
        $addFields: {
          currencyVal: { $toDouble: { $ifNull: ["$currency.value", "1"] } }
        }
      },
      {
        $addFields: {
          stakeINR: { $divide: [{ $toDouble: { $ifNull: ["$stake", 0] } }, "$currencyVal"] },
          plINR: { $divide: [{ $toDouble: { $ifNull: ["$pl", 0] } }, "$currencyVal"] },
          liabilityINR: { $divide: [{ $toDouble: { $ifNull: ["$liability", 0] } }, "$currencyVal"] }
        }
      },
      {
        $group: {
          _id: { userId: "$userId", marketId: "$marketId" },
          pl: { $sum: "$plINR" },
          betCount: { $sum: 1 },
          winCount: { $sum: { $cond: [{ $gt: ["$plINR", 0] }, 1, 0] } },
          lossCount: { $sum: { $cond: [{ $lt: ["$plINR", 0] }, 1, 0] } },
          backCount: {
            $sum: { $cond: [{ $eq: ["$selectionType", "back"] }, 1, 0] }
          },
          layCount: {
            $sum: { $cond: [{ $eq: ["$selectionType", "lay"] }, 1, 0] }
          },
          totalStake: { $sum: "$stakeINR" },
          totalLiability: { $sum: "$liabilityINR" },
          // betfairCost in INR: stakeINR * (percentage / 100)
          betfairCost: { 
            $sum: { 
              $multiply: ["$stakeINR", { $divide: [{ $ifNull: ["$betFairPercentage", 0] }, 100] }] 
            } 
          },
          sportId: { $first: "$sportId" },
          leagueId: { $first: "$leagueId" },
          eventId: { $first: "$eventId" },
          bettingType: { $first: "$bettingType" },
          marketType: { $first: "$marketType" }
        }
      }
    ]);

    logger.info(`Aggregated ${marketAggregates.length} user-market pairs. Processing joins...`);

    for (const agg of marketAggregates) {
      const { userId, marketId } = agg._id;

      // Resilient Market Lookup Logic:
      // 1. Try finding directly in MarketSettled by _id
      let marketInfo = await MarketSettled.findById(marketId);
      // console.log(marketInfo,"for",marketId)
      // 2. If not found, check Market collection to get the string marketId
      // if (!marketInfo) {
      //   const primaryMarket = await Market.findById(marketId);
      //   if (primaryMarket && primaryMarket.marketId) {
      //     // 3. Search MarketSettled by the string marketId obtained from primary market
      //     marketInfo = await MarketSettled.findOne({ marketId: primaryMarket.marketId });
      //   }
      // }

      let marketName = marketInfo ? marketInfo.marketName : null;
      
      if (!marketName) {
        // Fallback chain: bettingType -> marketType -> "Unknown Market"
        marketName = agg.bettingType || agg.marketType || 'Unknown Market';
      }
      
      if (!marketInfo) {
        logger.debug(`Market data missing for ID: ${marketId}`);
      }

      // Pull SportShare from User
      const userInfo = await User.findById(userId);
      const sportShare = userInfo ? (userInfo.sportShares || 0) : 0;
      
      // layerCost = sportShare % of pl generated over a single market
      const layerCost = (agg.pl * sportShare) / 100;

      await MarketAnalytics.findOneAndUpdate(
        { userId, marketId },
        {
          $set: {
            marketName,
            sportId: agg.sportId,
            leagueId: agg.leagueId,
            eventId: agg.eventId,
            pl: agg.pl,
            betCount: agg.betCount,
            backCount: agg.backCount,
            layCount: agg.layCount,
            totalStake: agg.totalStake,
            totalLiability: agg.totalLiability,
            betfairCost: agg.betfairCost,
            layerCost: layerCost
          }
        },
        { upsert: true }
      );
    }

    logger.info('Market level aggregation complete. Rolling up hierarchy...');

    // 2. Roll up to Event, League, Sport
    await rollupHierarchy(EventAnalytics, 'eventId', MarketAnalytics);
    await rollupHierarchy(LeagueAnalytics, 'leagueId', MarketAnalytics);
    await rollupHierarchy(SportAnalytics, 'sportId', MarketAnalytics);

    // 3. Time Frame aggregation
    await aggregateTimeframes(role7UserIds);

    // 4. Global User Summary Sync (Powers 'All-Time' stats)
    await syncGlobalAggregates(role7UserIds);

    logger.info('Historical Aggregation Finished Successfully.');
    console.info('>>> HISTORICAL AGGREGATION COMPLETED <<<');
  } catch (error) {

    logger.error(`Historical Aggregation Error: ${error.message}`);
    throw error;
  }
};

/**
 * Rolls up metrics from a lower level (e.g. MarketAnalytics) to a higher level
 * (EventAnalytics, LeagueAnalytics, SportAnalytics).
 * 
 * FIX: Previously, records with leagueIds that existed in MarketAnalytics but not 
 * in LeagueAnalytics were silently skipped. This was because `continue` was only 
 * catching null/undefined, but not stringified ObjectIds or mismatched types.
 * 
 * Now we explicitly filter out any falsy or empty string IDs before upserting.
 */
async function rollupHierarchy(TargetModel, idField, SourceModel) {
  const rollup = await SourceModel.aggregate([
    {
      // Only group documents where the idField actually exists and is not null
      $match: { [idField]: { $exists: true, $ne: null } }
    },
    {
      $group: {
        _id: { userId: "$userId", [idField]: `$${idField}` },
        pl: { $sum: "$pl" },
        betCount: { $sum: "$betCount" },
        winCount: { $sum: "$winCount" },
        lossCount: { $sum: "$lossCount" },
        backCount: { $sum: "$backCount" },
        layCount: { $sum: "$layCount" },
        totalStake: { $sum: "$totalStake" },
        totalLiability: { $sum: "$totalLiability" },
        betfairCost: { $sum: "$betfairCost" },
        layerCost: { $sum: "$layerCost" },
        sportId: { $first: "$sportId" },
        leagueId: { $first: "$leagueId" }
      }
    }
  ]);

  logger.info(`[rollupHierarchy] Rolling up ${rollup.length} records into ${TargetModel.modelName} by ${idField}`);

  let upserted = 0;
  let skipped = 0;

  for (const item of rollup) {
    const fieldValue = item._id[idField];

    // Skip if the ID is missing, null, or an empty string
    if (!fieldValue || fieldValue.toString().trim() === '') {
      skipped++;
      continue;
    }

    const update = { ...item };
    delete update._id;

    await TargetModel.findOneAndUpdate(
      { userId: item._id.userId, [idField]: fieldValue },
      { $set: update },
      { upsert: true }
    );
    upserted++;
  }

  if (skipped > 0) {
    logger.warn(`[rollupHierarchy] Skipped ${skipped} records in ${TargetModel.modelName} due to missing ${idField}. Upserted: ${upserted}.`);
  } else {
    logger.info(`[rollupHierarchy] ${TargetModel.modelName}: ${upserted} records upserted successfully.`);
  }
}


/**
 * Aggregates timeframes (Daily, Weekly, Monthly, Yearly) from raw bets
 */
async function aggregateTimeframes(role7UserIds) {
  const timeframes = [
    { name: 'daily', unit: 'day' },
    { name: 'weekly', unit: 'week' },
    { name: 'monthly', unit: 'month' },
    { name: 'yearly', unit: 'year' }
  ];

  for (const tf of timeframes) {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const aggregates = await SportSettleBet.aggregate([
      { $match: { userId: { $in: role7UserIds }, createdAt: { $gte: sixMonthsAgo } } },
      {
        $addFields: {
          currencyVal: { $toDouble: { $ifNull: ["$currency.value", "1"] } }
        }
      },
      {
        $addFields: {
          stakeINR: { $divide: [{ $toDouble: { $ifNull: ["$stake", 0] } }, "$currencyVal"] },
          plINR: { $divide: [{ $toDouble: { $ifNull: ["$pl", 0] } }, "$currencyVal"] },
          liabilityINR: { $divide: [{ $toDouble: { $ifNull: ["$liability", 0] } }, "$currencyVal"] }
        }
      },
      {
        $group: {
          _id: { 
            userId: "$userId", 
            timestamp: { 
              $dateTrunc: { 
                date: "$createdAt", 
                unit: tf.unit 
              } 
            } 
          },
          pl: { $sum: "$plINR" },
          betCount: { $sum: 1 },
          winCount: { $sum: { $cond: [{ $gt: ["$plINR", 0] }, 1, 0] } },
          lossCount: { $sum: { $cond: [{ $lt: ["$plINR", 0] }, 1, 0] } },
          backCount: { $sum: { $cond: [{ $eq: ["$selectionType", "back"] }, 1, 0] } },
          layCount: { $sum: { $cond: [{ $eq: ["$selectionType", "lay"] }, 1, 0] } },
          totalStake: { $sum: "$stakeINR" },
          totalLiability: { $sum: "$liabilityINR" },
          betfairCost: { 
            $sum: { $multiply: ["$stakeINR", { $divide: [{ $ifNull: ["$betFairPercentage", 0] }, 100] }] } 
          }
        }
      }
    ]);

    for (const agg of aggregates) {
      // For timeframe, layerCost is usually aggregated from market level, 
      // but if we need it here, we'd need to sum the pre-computed market layer costs for that user in that period.
      // However, per PRD/USER, layerCost is specifically tied to Market PL.
      // We will sum the layerCost from MarketAnalytics within this timeframe if we want consistency, 
      // or just focus on the core metrics here.
      
      await TimeFrameAnalytics.findOneAndUpdate(
        { 
          userId: agg._id.userId, 
          timeframe: tf.name, 
          timestamp: agg._id.timestamp 
        },
        {
          $set: {
            pl: agg.pl,
            betCount: agg.betCount,
            winCount: agg.winCount,
            lossCount: agg.lossCount,
            backCount: agg.backCount,
            layCount: agg.layCount,
            totalStake: agg.totalStake,
            totalLiability: agg.totalLiability,
            betfairCost: agg.betfairCost
          }
        },
        { upsert: true }
      );
    }
  }
}

/**
 * Syncs the UserAggregate collection for all-time stats
 */
async function syncGlobalAggregates(role7UserIds) {
  logger.info(`[syncGlobalAggregates] Syncing global summaries for ${role7UserIds.length} users...`);

  const globalAggs = await SportSettleBet.aggregate([
    { $match: { userId: { $in: role7UserIds } } },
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
        lossCount: { $sum: { $cond: [{ $lt: ["$plINR", 0] }, 1, 0] } },
        betfairCost: { 
          $sum: { $multiply: ["$stakeINR", { $divide: [{ $ifNull: ["$betFairPercentage", 0] }, 100] }] } 
        }
      }
    }
  ]);

  for (const agg of globalAggs) {
    const winRate = agg.betCount > 0 ? (agg.winCount / agg.betCount) : 0;
    const roi = agg.totalStake > 0 ? (agg.totalPl / agg.totalStake) : 0;

    await UserAggregate.findOneAndUpdate(
      { userId: agg._id },
      {
        $set: {
          totalPl: agg.totalPl,
          totalStake: agg.totalStake,
          betCount: agg.betCount,
          winCount: agg.winCount,
          lossCount: agg.lossCount,
          winRate,
          roi,
          betfairCost: agg.betfairCost,
          lastSeen: new Date()
        }
      },
      { upsert: true }
    );
  }
  
  logger.info(`[syncGlobalAggregates] Global summaries updated for ${globalAggs.length} users.`);
}

