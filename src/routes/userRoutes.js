import express from 'express';
import UserAggregate from '../models/UserAggregate.js';
import logger from '../config/logger.js';
import { successResponseData } from '../utils/Response.js';

const router = express.Router();

// GET /users -> returns ranked user list (by riskScore or profit)
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const sortBy = req.query.sortBy || 'totalPl'; // riskScore, totalPl, roi
    
    const users = await UserAggregate.find()
      .sort({ [sortBy]: -1 })
      .limit(limit);
    
    return successResponseData(res, users, 1, 'Users fetched successfully');
  } catch (error) {
    logger.error(`API Error (GET /users): ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /users/:id -> returns detailed behavioral profile
router.get('/:id', async (req, res) => {
  try {
    const user = await UserAggregate.findOne({ userId: req.params.id });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    return successResponseData(res, user, 1, 'User detailed profile fetched successfully');
  } catch (error) {
    logger.error(`API Error (GET /users/:id): ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
