import fs from 'fs/promises';
import path from 'path';
import { User } from '../../models/main-betting-server-db-models.js';
import { TimeFrameAnalytics } from '../../models/AnalyticsModels.js';
import UserAggregate from '../../models/UserAggregate.js';
import RuleExecution from '../../models/RuleExecution.js';
import logger from '../../config/logger.js';
import { generateAnalysisDossier } from '../intelligence/explanationEngine.js';

class RuleEvaluator {
  constructor() {
    this.rulesPath = path.resolve(process.cwd(), 'rules.json');
    this.rulesConfig = null;
  }

  async loadConfig() {
    try {
      if (!this.rulesConfig) {
        const data = await fs.readFile(this.rulesPath, 'utf8');
        this.rulesConfig = JSON.parse(data);
      }
      return this.rulesConfig;
    } catch (error) {
      logger.error(`Failed to load rules.json: ${error.message}`);
      throw error;
    }
  }

  /**
   * Main entry point to evaluate rules for a user
   * @param {string} userId
   * @param {Object} options - { onDemand: boolean }
   */
  async evaluate(userId, options = {}) {
    const { onDemand = false } = options;
    console.log(`[RuleEvaluator] 🏁 Starting evaluation for user: ${userId} (On-Demand: ${onDemand})`);

    try {
      const config = await this.loadConfig();
      const matchedRules = [];
      
      // 1. Fetch User Base Data
      const userAggregate = await UserAggregate.findOne({ userId });
      const userBase = await User.findById(userId);
      
      if (!userBase) {
        logger.warn(`RuleEvaluator: User ${userId} not found.`);
        return null;
      }

      // 2. Process each rule
      for (const rule of config.rules) {
        const isMatch = await this.checkCondition(userId, rule.condition, userAggregate);
        
        if (isMatch) {
          matchedRules.push({
            ruleId: rule.id,
            ruleName: rule.name,
            category: rule.category,
            type: rule.type,
            impact: {
              riskScore: rule.impact.risk_score || 0,
              betfairAdjustment: rule.impact.betfair_adjustment || 0
            },
            explanation: rule.explanation
          });
        }
      }

      // 🛑 Skip early if no rules matched, UNLESS it's an on-demand audit request
      if (matchedRules.length === 0 && !onDemand) {
        console.log(`[RuleEvaluator] ⏹️ No rules matched for ${userId}. Skipping AI analysis.`);
        return null;
      }

      // 3. Calculate Totals
      const totalRiskScore = matchedRules.reduce((sum, r) => sum + r.impact.riskScore, 0);
      const totalAdjustment = matchedRules.reduce((sum, r) => sum + r.impact.betfairAdjustment, 0);

      const oldBetfairPercentage = userBase.betFairShare || config.decision_engine.dynamic_actions.betfair_percentage.default;
      let newBetfairPercentage = oldBetfairPercentage + totalAdjustment;

      // Constrain by min/max
      const { min, max } = config.decision_engine.dynamic_actions.betfair_percentage;
      newBetfairPercentage = Math.max(min, Math.min(max, newBetfairPercentage));

      // 4. Record Execution
      const execution = new RuleExecution({
        userId,
        matchedRules,
        totalRiskScore,
        totalBetfairAdjustment: totalAdjustment,
        oldBetfairPercentage,
        newBetfairPercentage
      });

      // 4.5 Generate AI Insights (L4)
      console.log(`[RuleEvaluator] 📈 Fetching timeframe analytics for AI context...`);
      const [lastMonthly, lastDaily] = await Promise.all([
        TimeFrameAnalytics.findOne({ userId, timeframe: 'monthly' }).sort({ timestamp: -1 }),
        TimeFrameAnalytics.findOne({ userId, timeframe: 'daily' }).sort({ timestamp: -1 })
      ]);

      const analyticalData = {
        summary: userAggregate,
        monthly: lastMonthly,
        daily: lastDaily
      };

      console.log(`[RuleEvaluator] 🤖 Calling AI explanation engine (Dossier)...`);
      // const { performanceInsight, behavioralInsight } = await generateAnalysisDossier(execution, analyticalData);
      const { performanceInsight, behavioralInsight } = await generateAnalysisDossier(
  execution,
  analyticalData,
  options.mode || 'full'   // pass mode from the API call options
);
      execution.performanceInsight = performanceInsight;
      execution.behavioralInsight = behavioralInsight;
      
      await execution.save();
      console.log(`[RuleEvaluator] ✨ AI Analysis complete and saved for ${userId}.`);

      return execution;

    } catch (error) {
      console.error(`[RuleEvaluator] ❌ CRITICAL ERROR: ${error.message}`);
      logger.error(`RuleEvaluator.evaluate Error for user ${userId}: ${error.message}`);
      throw error; 
    }
  }

  /**
   * Evaluates a single condition (logical or metric-based)
   */
  async checkCondition(userId, condition, userAggregate) {
    if (condition.all) {
      for (const sub of condition.all) {
        if (!(await this.checkCondition(userId, sub, userAggregate))) return false;
      }
      return true;
    }

    if (condition.any) {
      for (const sub of condition.any) {
        if (await this.checkCondition(userId, sub, userAggregate)) return true;
      }
      return false;
    }

    // Leaf condition: metric evaluation
    const actualValue = await this.resolveMetric(userId, condition.metric, condition.time_window, userAggregate);
    
    return this.compare(actualValue, condition.operator, condition.value);
  }

  /**
   * Resolves a metric name into a concrete value
   */
  async resolveMetric(userId, metricName, timeWindow, userAggregate) {
    // 1. If no timeWindow, pull from UserAggregate (all-time stats)
    if (!timeWindow) {
      if (!userAggregate) return 0; // No aggregate data — return 0, don't guess
      if (userAggregate[metricName] !== undefined) return userAggregate[metricName];
      return 0;
    }

    // 2. Handle timeframe-based metrics from TimeFrameAnalytics
    if (timeWindow) {
      let timeframe = 'daily';
      if (timeWindow === '30d') timeframe = 'monthly';
      if (timeWindow === '14d' || timeWindow === '7d') timeframe = 'weekly';

      const record = await TimeFrameAnalytics.findOne({ userId, timeframe }).sort({ timestamp: -1 });
      if (!record || record.betCount === 0) return 0;

      switch (metricName) {
        case 'win_rate': {
          return record.betCount > 0 ? (record.winCount || 0) / record.betCount : 0;
        }
        case 'roi': return record.totalStake > 0 ? (record.pl / record.totalStake) : 0;
        case 'net_profit': return record.pl || 0;
        case 'total_bets': return record.betCount || 0;
        default: return record[metricName] || 0;
      }
    }

    return 0;
  }

  compare(actual, operator, expected) {
    switch (operator) {
      case '>': return actual > expected;
      case '<': return actual < expected;
      case '>=': return actual >= expected;
      case '<=': return actual <= expected;
      case '==': return actual === expected;
      default: return false;
    }
  }
}

export default new RuleEvaluator();
