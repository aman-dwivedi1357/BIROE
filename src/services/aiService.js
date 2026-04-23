import { GoogleGenerativeAI } from "@google/generative-ai";
import logger from '../config/logger.js';
import dotenv from 'dotenv';

dotenv.config();

class AIService {
  constructor() {
    this.apiKey = process.env.GENAI_API_KEY?.trim();
    this.genAI = this.apiKey ? new GoogleGenerativeAI(this.apiKey) : null;
  }

  /**
   * Returns a model instance with the system prompt properly separated.
   * A new instance is created per call because systemInstruction is set at
   * model-init time in the Gemini SDK — you cannot change it per-request
   * on a shared instance.
   */
  getModel(systemPrompt) {
    if (!this.genAI) return null;
    return this.genAI.getGenerativeModel({
      model: "gemini-2.5-flash",       // minimum capable model for this task
      systemInstruction: systemPrompt, // correctly separated from user content
      generationConfig: {
        temperature: 0.2,       // low = factual, consistent, less creative drift
        topP: 0.8,
        maxOutputTokens: 1500,
      }
    });
  }

  /**
   * Generates a descriptive analysis using Generative AI.
   * @param {string} systemPrompt - The role and instructions for the AI
   * @param {Object} contextData  - The pre-processed data object to analyze
   * @returns {Promise<string>}   - Plain English analysis
   */
  async generateAnalysis(systemPrompt, contextData) {
    const model = this.getModel(systemPrompt);

    if (!model) {
      logger.warn("AI Service: GENAI_API_KEY is missing. Using fallback.");
      return this.fallbackAnalysis(contextData);
    }

    try {
      // User turn contains ONLY the data — no instructions mixed in
      const userMessage = `### INPUT DATA\n${JSON.stringify(contextData, null, 2)}`;

      const result = await model.generateContent(userMessage);
      const response = await result.response;
      const text = response.text().trim();

      if (!text || text.length < 50) {
        logger.warn("AI Service: Response too short, likely a model failure. Returning fallback.");
        return this.fallbackAnalysis(contextData);
      }

      return text;

    } catch (error) {
      logger.error(`AI Service Error: ${error.message}`);
      return "Unable to generate AI analysis at this time. Please review raw data manually.";
    }
  }

  /**
   * Fallback when AI is unavailable — produces a minimal but accurate summary
   * directly from the pre-processed context object.
   */
  fallbackAnalysis(data) {
    if (data.all_time) {
      // Performance context fallback
      const a = data.all_time;
      const m = data.last_30_days || {};
      const rules = data.risk_rules_triggered || [];

      return [
        `All-time: ${a.net_result}. Total bets: ${a.total_bets} (${a.bets_won} won, ${a.bets_lost} lost). Win rate: ${a.win_rate}. ROI: ${a.roi}.`,
        `Last 30 days: ${m.net_result || 'not recorded'}. Bets: ${m.total_bets || 0}. Staked: ${m.total_staked || 'N/A'}.`,
        rules.length === 0
          ? 'No performance risk rules triggered.'
          : `Rules triggered: ${rules.map(r => r.rule_name).join(', ')}.`,
        `Recommendation: ${data.recommendation}.`
      ].join(' ');
    }

    if (data.behavioral_signals_triggered !== undefined) {
      // Behavioral context fallback
      const signals = data.behavioral_signals_triggered || [];
      return signals.length === 0
        ? 'No behavioral risk signals detected.'
        : `Behavioral signals triggered: ${signals.map(s => s.signal_name).join(', ')}.`;
    }

    return "Insufficient data for analysis.";
  }
}

export default new AIService();