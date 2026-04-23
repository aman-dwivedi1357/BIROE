import RuleEvaluator from '../modules/rules/ruleEvaluator.js';
import aiService from '../services/aiService.js';
import { BEHAVIORAL_SYSTEM_PROMPT } from '../modules/intelligence/prompts/behavioralPrompt.js';
import { TimeFrameAnalytics } from '../models/AnalyticsModels.js';
import RuleExecution from '../models/RuleExecution.js';
import logger from '../config/logger.js';
import { successResponseData } from '../utils/Response.js';

/**
 * 🤖 On-Demand Performance Analysis
 * Re-runs the rule engine and AI storytelling for a specific user.
 */
export const triggerPerformanceAnalysis = async (req, res) => {
  // console.log("api got hit")
  try {
    const { userId } = req.params;
    
    // Evaluate rules and generate L4 insights automatically (Force AI even if 0 rules match)
    const execution = await RuleEvaluator.evaluate(userId, { onDemand: true });
    
    if (!execution) {
      return res.status(404).json({ error: 'User not found or analysis failed' });
    }



    const data = {
      insight: execution.performanceInsight,
      recommendation: `${execution.totalBetfairAdjustment > 0 ? '+' : ''}${execution.totalBetfairAdjustment}% adjustment suggested.`
    };
    // console.log("data", data)

    return successResponseData(res, data, 1, 'Performance analysis refreshed successfully.');
  } catch (error) {
    logger.error(`triggerPerformanceAnalysis error: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/**
 * 👤 On-Demand Behavioral Analysis
 * Forces the AI to profile the user based on raw telemetry data, even if no rules were triggered.
 */
export const triggerBehavioralAnalysis = async (req, res) => {
  try {
    const { userId } = req.params;

    // 1. Gather raw behavioral context (Timeline of activity)
    const recentActivity = await TimeFrameAnalytics.find({ userId })
      .sort({ timestamp: -1 })
      .limit(30)
      .select('timeframe timestamp betCount totalStake pl');

    // 2. Format context for AI
    const contextData = {
      userId,
      analyticalData: recentActivity,
      note: "Explicit manual audit requested by administrator."
    };

    // 3. Call AI Service directly with Behavioral Prompt
    const descriptiveInsight = await aiService.generateAnalysis(BEHAVIORAL_SYSTEM_PROMPT, contextData);

    // 4. Update the latest RuleExecution record with this fresh insight if it exists
    await RuleExecution.findOneAndUpdate(
      { userId },
      { $set: { behavioralInsight: descriptiveInsight } },
      { sort: { createdAt: -1 } }
    );

    return successResponseData(res, { behavioralInsight: descriptiveInsight }, 1, 'Behavioral profile generated successfully.');
  } catch (error) {
    logger.error(`triggerBehavioralAnalysis error: ${error.message}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
