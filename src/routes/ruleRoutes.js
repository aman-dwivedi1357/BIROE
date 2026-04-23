import express from 'express';
import Rule from '../models/Rule.js';
import logger from '../config/logger.js';
import { successResponseData } from '../utils/Response.js';

const router = express.Router();

// POST /rules -> Create or update rule
router.post('/', async (req, res) => {
  try {
    const { name, conditions, action, target } = req.body;
    
    const rule = await Rule.findOneAndUpdate(
      { name },
      { conditions, action, target, status: 'active' },
      { upsert: true, new: true }
    );
    
    return successResponseData(res, rule, 1, 'Rule updated successfully');
  } catch (error) {
    logger.error(`API Error (POST /rules): ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /rules -> List all rules
router.get('/', async (req, res) => {
  try {
    const rules = await Rule.find();
    return successResponseData(res, rules, 1, 'Rules fetched successfully');
  } catch (error) {
    logger.error(`API Error (GET /rules): ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
