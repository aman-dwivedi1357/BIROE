import express from 'express';
import userRoutes from './userRoutes.js';
import ruleRoutes from './ruleRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import intelligenceRoutes from './intelligenceRoutes.js';

const router = express.Router();

router.use('/users', userRoutes);
router.use('/rules', ruleRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/intelligence', intelligenceRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

export default router;
