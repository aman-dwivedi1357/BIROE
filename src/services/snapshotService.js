import TimeFrameAggregate from '../models/TimeFrameAggregate.js';
import UserAggregate from '../models/UserAggregate.js';
import logger from '../config/logger.js';

/**
 * Creates a snapshot for all users for a given timeframe
 * @param {string} timeframe - '1h', '24h', '7d', '30d'
 */
export const createSnapshots = async (timeframe) => {
  const endTime = new Date();
  let startTime = new Date();

  switch (timeframe) {
    case '1h': startTime.setHours(startTime.getHours() - 1); break;
    case '24h': startTime.setHours(startTime.getHours() - 24); break;
    case '7d': startTime.setDate(startTime.getDate() - 7); break;
    case '30d': startTime.setDate(startTime.getDate() - 30); break;
  }

  logger.info(`snapshot-service: Creating ${timeframe} snapshots for period starting ${startTime.toISOString()}`);

  try {
    // In a production system, we would calculate the DELTA between now and the previous snapshot
    // For this implementation, we'll store the CUMULATIVE state as a simple snapshot
    // This allows for easy trend analysis by comparing snapshots.
    
    const users = await UserAggregate.find({});
    
    const snapshots = users.map(user => ({
      userId: user.userId,
      timeframe,
      startTime,
      endTime,
      metrics: {
        totalPl: user.totalPl,
        totalStake: user.totalStake,
        totalLiability: user.totalLiability,
        betCount: user.betCount,
        winCount: user.winCount,
        lossCount: user.lossCount,
        roi: user.roi,
      },
      dimensions: user.dimensions
    }));

    if (snapshots.length > 0) {
      await TimeFrameAggregate.insertMany(snapshots);
      logger.info(`snapshot-service: Successfully created ${snapshots.length} snapshots for ${timeframe}`);
    }
  } catch (error) {
    logger.error(`snapshot-service: Error creating snapshots: ${error.message}`);
  }
};
