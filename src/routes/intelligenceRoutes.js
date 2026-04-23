import express from 'express';
import { 
  triggerPerformanceAnalysis, 
  triggerBehavioralAnalysis 
} from '../controllers/intelligenceController.js';
import ruleEvaluator from '../modules/rules/ruleEvaluator.js';
import { successResponseData } from '../utils/Response.js';

const router = express.Router();

/**
 * ⚡ Trigger Performance Analysis (On-Demand)
 */
// router.post('/analyze/:userId/performance', triggerPerformanceAnalysis);

/**
 * 👤 Trigger Behavioral Profile (On-Demand)
 */
// router.post('/analyze/:userId/behavior', triggerBehavioralAnalysis);



// In your route handler (wherever POST /analyze/:userId/performance is defined):
router.post('/analyze/:userId/performance', async (req, res) => {
  try {
    const execution = await ruleEvaluator.evaluate(req.params.userId, { 
      onDemand: true, 
      mode: 'performance' 
    });

    const data = {
      insight: execution.performanceInsight,
      recommendation: `${execution.totalBetfairAdjustment > 0 ? '+' : ''}${execution.totalBetfairAdjustment}% adjustment suggested.`
    };

    return successResponseData(res, data, 1, 'Performance analysis refreshed successfully.');
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.post('/analyze/:userId/behavior', async (req, res) => {
  try {
    const execution = await ruleEvaluator.evaluate(req.params.userId, { 
      onDemand: true, 
      mode: 'behavioral' 
    });

    return successResponseData(res, { insight: execution.behavioralInsight }, 1, 'Behavioral profile generated successfully.');
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.post('/analyze/:userId/full', async (req, res) => {
  try {
    const execution = await ruleEvaluator.evaluate(req.params.userId, { 
      onDemand: true, 
      mode: 'full' 
    });

    const data = {
      performanceInsight: execution.performanceInsight,
      behavioralInsight: execution.behavioralInsight,
      recommendation: `${execution.totalBetfairAdjustment > 0 ? '+' : ''}${execution.totalBetfairAdjustment}% adjustment suggested.`
    };

    return successResponseData(res, data, 1, 'Full intelligence dossier generated.');
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
export default router;
