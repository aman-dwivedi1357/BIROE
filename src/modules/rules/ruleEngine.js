import Rule from '../../models/Rule.js';
import UserInsight from '../../models/UserInsight.js';
import TimeFrameAggregate from '../../models/TimeFrameAggregate.js';
import logger from '../../config/logger.js';
import { generateExplanation } from '../intelligence/explanationEngine.js';

/**
 * Evaluates active rules against user data, including trend analysis.
 * @param {Object} user - UserAggregate object
 */
export const evaluateRulesForUser = async (user) => {
  try {
    const activeRules = await Rule.find({ status: 'active', target: 'user' });

    for (const rule of activeRules) {
      let isMatch = true;

      for (const condition of rule.conditions) {
        const currentVal = user[condition.field];
        
        // Handle trend-based or historical conditions
        if (condition.timeframe !== 'current') {
          const historicalData = await TimeFrameAggregate.findOne({
            userId: user.userId,
            timeframe: condition.timeframe
          }).sort({ startTime: -1 });

          if (!historicalData) {
            isMatch = false;
            break;
          }

          const pastVal = historicalData.metrics[condition.field];
          
          if (condition.operator === 'increasing' && currentVal <= pastVal) isMatch = false;
          if (condition.operator === 'decreasing' && currentVal >= pastVal) isMatch = false;
        } else {
          // Standard value-based conditions
          switch (condition.operator) {
            case 'gt': if (!(currentVal > condition.value)) isMatch = false; break;
            case 'lt': if (!(currentVal < condition.value)) isMatch = false; break;
            case 'gte': if (!(currentVal >= condition.value)) isMatch = false; break;
            case 'lte': if (!(currentVal <= condition.value)) isMatch = false; break;
            case 'eq': if (!(currentVal === condition.value)) isMatch = false; break;
          }
        }

        if (!isMatch) break;
      }

      if (isMatch) {
        const explanation = generateExplanation(rule, user);
        logger.warn(`BIROE Intelligence: Rule Triggered - ${explanation}`);
        
        await UserInsight.findOneAndUpdate(
          { userId: user.userId, ruleId: rule._id, resolved: false },
          {
            $set: {
              type: 'risk_behavior',
              severity: rule.action === 'block' ? 'critical' : 'medium',
              details: { 
                ruleName: rule.name, 
                explanation,
                triggeredAt: new Date()
              }
            }
          },
          { upsert: true }
        );
      }
    }
  } catch (error) {
    logger.error(`Rule Engine Evaluation Error: ${error.message}`);
  }
};
