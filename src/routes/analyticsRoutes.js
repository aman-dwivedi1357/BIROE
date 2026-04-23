import express from 'express';
import { 
  getTopMovers, 
  searchUsers, 
  getUserDossier,
  initHistorical
} from '../controllers/analyticsController.js';

const router = express.Router();

/**
 * 🚀 Discovery: Global rankings of profit/loss makers
 */
router.get('/global/rankings', getTopMovers);

/**
 * 🔍 Search: Find users and high-level stats
 */
router.get('/search', searchUsers);

/**
 * 📑 Deep Dive: Comprehensive user intelligence dossier
 */
router.get('/user/:userId/dossier', getUserDossier);

/**
 * 🛠️ Maintenance: Trigger full historical aggregation
 */
router.get('/init-historical', initHistorical);

/**
 * Get Market Analytics for a user
 */
router.get('/user/:userId/markets', async (req, res) => {
  try {
    const data = await MarketAnalytics.find({ userId: req.params.userId }).sort({ pl: -1 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get Event Analytics for a user
 */
router.get('/user/:userId/events', async (req, res) => {
  try {
    const data = await EventAnalytics.find({ userId: req.params.userId }).populate('eventId').sort({ pl: -1 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get Sport Analytics for a user
 */
router.get('/user/:userId/sports', async (req, res) => {
  try {
    const data = await SportAnalytics.find({ userId: req.params.userId }).populate('sportId').sort({ pl: -1 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get Timeframe Analytics for a user
 */
router.get('/user/:userId/timeframes', async (req, res) => {
  try {
    const { type } = req.query; // daily, weekly, monthly, yearly
    const filter = { userId: req.params.userId };
    if (type) filter.timeframe = type;
    
    const data = await TimeFrameAnalytics.find(filter).sort({ timestamp: -1 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
