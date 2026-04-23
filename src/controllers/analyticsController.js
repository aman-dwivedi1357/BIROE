import { 
  MarketAnalytics, 
  EventAnalytics, 
  LeagueAnalytics, 
  SportAnalytics, 
  TimeFrameAnalytics 
} from '../models/AnalyticsModels.js';
import { runHistoricalAggregation } from '../services/historicalAggregator.js';
import RuleExecution from '../models/RuleExecution.js';
import { User } from '../models/main-betting-server-db-models.js';
import mongoose from 'mongoose';
import logger from '../config/logger.js';
import { successResponseData } from '../utils/Response.js';

/**
 * 🚀 Discovery API: Global Rankings
 * Uses MongoDB aggregation to rank users by performance metrics.
 */
export const getTopMovers = async (req, res) => {
  try {
    const { 
      sortBy = 'pl',         // 'pl', 'totalStake', 'roi'
      order = 'desc',       // 'desc' (Profit Makers/Activity), 'asc' (Loss Makers)
      limit = 20,
      timeframe = 'monthly', // daily, weekly, monthly, yearly
      sportId
    } = req.query;

    const sortDir = order === 'desc' ? -1 : 1;
    
    const pipeline = [
      // 1. Filter by timeframe and optional sport
      { $match: { timeframe } },
      ...(sportId ? [{ $match: { sportId: new mongoose.Types.ObjectId(sportId) } }] : []),

      // 2. Sort by metric
      { $sort: { [sortBy]: sortDir } },

      // 3. Limit results
      { $limit: parseInt(limit) },

      // 4. Lookup user info for display
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },

      // 5. Final Projection
      {
        $project: {
          _id: 1,
          userId: 1,
          username: '$userInfo.username',
          name: '$userInfo.name',
          pl: 1,
          totalStake: 1,
          betCount: 1,
          roi: { 
            $cond: [
              { $eq: ['$totalStake', 0] }, 
              0, 
              { $divide: ['$pl', '$totalStake'] } 
            ] 
          }
        }
      }
    ];

    const data = await TimeFrameAnalytics.aggregate(pipeline);
    // console.log(data);
    return successResponseData(res, data, 1, 'Rankings fetched successfully');
  } catch (error) {
    logger.error(`getTopMovers error: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/**
 * 🔍 Search Tool: Find users with summary stats
 */
export const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.status(400).json({ error: 'Search query required' });

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { name: { $regex: query, $options: 'i' } }
      ]
    }).limit(10).select('username name role betFairShare');

    return successResponseData(res, users, 1, 'Users found successfully');
  } catch (error) {
    logger.error(`searchUsers error: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/**
 * 📑 Deep Dive Dossier: Consolidated user intelligence
 * Pulls every hierarchical detail into one object.
 */
export const getUserDossier = async (req, res) => {
  try {
    const { userId } = req.params;
    const { timeframe = 'monthly', sportId, leagueId, eventId } = req.query;

    const userObjectId = new mongoose.Types.ObjectId(userId);

    // 1. Always fetch User Summary
    const userInfo = await User.findById(userId).select('-password');
    if (!userInfo) return res.status(404).json({ error: 'User not found' });

    // 2. Identify Drill-down Level & Filter
    let filterType = 'sports';
    let mongoFilter = { userId };
    let hierarchyPromise;

    if (eventId) {
      filterType = 'markets';
      mongoFilter.eventId = eventId;
      hierarchyPromise = MarketAnalytics.find(mongoFilter)
        .populate('sportId', 'name')
        .populate('leagueId', 'name')
        .populate('eventId', 'name')
        .sort({ pl: -1 })
        .limit(10);
    } else if (leagueId) {
      filterType = 'events';
      mongoFilter.leagueId = leagueId;
      hierarchyPromise = EventAnalytics.find(mongoFilter)
        .populate('eventId', 'name')
        .populate('leagueId', 'name')
        .populate('sportId', 'name')
        .sort({ pl: -1 });
    } else if (sportId) {
      filterType = 'leagues';
      mongoFilter.sportId = sportId;
      hierarchyPromise = LeagueAnalytics.find(mongoFilter)
        .populate('leagueId', 'name')
        .populate('sportId', 'name')
        .sort({ pl: -1 });
    } else {
      filterType = 'sports';
      hierarchyPromise = SportAnalytics.find(mongoFilter)
        .populate('sportId', 'name')
        .sort({ pl: -1 });
    }

    const [timeframeStats, rawHierarchy] = await Promise.all([
      TimeFrameAnalytics.find({ userId, timeframe }).sort({ timestamp: -1 }).limit(10),
      hierarchyPromise
    ]);

    // 3. Map Hierarchy Data with names
    let hierarchyData = [];
    if (filterType === 'sports') {
      hierarchyData = rawHierarchy.map(s => ({
        ...s.toObject(),
        sportName: s.sportId?.name || 'Unknown Sport'
      }));
    } else if (filterType === 'leagues') {
      hierarchyData = rawHierarchy.map(l => ({
        ...l.toObject(),
        leagueName: l.leagueId?.name || 'Unknown League',
        sportName: l.sportId?.name || 'Unknown Sport'
      }));
    } else if (filterType === 'events') {
      hierarchyData = rawHierarchy.map(e => ({
        ...e.toObject(),
        eventName: e.eventId?.name || 'Unknown Event',
        leagueName: e.leagueId?.name || 'Unknown League',
        sportName: e.sportId?.name || 'Unknown Sport'
      }));
    } else if (filterType === 'markets') {
      hierarchyData = rawHierarchy.map(m => ({
        ...m.toObject(),
        sportName: m.sportId?.name || 'Unknown Sport',
        leagueName: m.leagueId?.name || 'Unknown League',
        eventName: m.eventId?.name || 'Unknown Event'
      }));
    }

    const dossier = {
      summary: {
        userId: userInfo._id,
        username: userInfo.username,
        role: userInfo.role,
        betFairPercentage: userInfo.betFairShare,
        sportShares: userInfo.sportShares
      },
      hierarchy: {
        type: filterType,
        data: hierarchyData
      },
      behavioral: {
        timeframe,
        recentTimeframes: timeframeStats
      }
    };

    return successResponseData(res, dossier, 1, 'User dossier fetched successfully');
  } catch (error) {
    logger.error(`getUserDossier error: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/**
 * 🛠️ Maintenance: Initialize Historical Aggregation
 * Re-runs the full aggregation pipeline for all users.
 */
export const initHistorical = async (req, res) => {
  try {
    logger.info('Manual historical aggregation triggered via API');
    
    // Trigger in backgound
    runHistoricalAggregation().then(() => {
      logger.info('Background historical aggregation completed successfully');
    }).catch(error => {
      logger.error(`Background historical aggregation failed: ${error.message}`);
    });

    return successResponseData(res, null, 1, 'Historical aggregation started in background');
  } catch (error) {
    logger.error(`initHistorical error: ${error.message}`);
    res.status(500).json({ error: 'Failed to start historical aggregation', details: error.message });
  }
};
