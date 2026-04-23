import aiService from '../../services/aiService.js';
import { PERFORMANCE_SYSTEM_PROMPT } from './prompts/performancePrompt.js';
import { BEHAVIORAL_SYSTEM_PROMPT } from './prompts/behavioralPrompt.js';
import { SportAnalytics } from '../../models/AnalyticsModels.js';
import { Sport } from '../../models/main-betting-server-db-models.js';

const toPlain = (doc) => {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') return doc.toObject();
  return doc;
};

const fmt = (n) =>
  n == null || n === 'N/A'
    ? 'not recorded'
    : `Rs ${Math.abs(Number(n)).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const fmtPL = (n) => {
  if (n == null || n === 'N/A') return 'not recorded';
  const val = Number(n);
  const abs = `Rs ${Math.abs(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  if (val > 0) return `NET PROFIT of ${abs}`;
  if (val < 0) return `NET LOSS of ${abs}`;
  return `BREAK EVEN (Rs 0)`;
};

const fmtPct = (n, decimals = 2) =>
  n == null || n === 'N/A' ? 'not recorded' : `${Number(n).toFixed(decimals)}%`;

// export const generateAnalysisDossier = async (ruleExecution, analyticalData = {}) => {
//   const { matchedRules, totalBetfairAdjustment } = ruleExecution;

//   console.log('[explanationEngine] 🚀 Starting Dossier Generation...');

//   const monthly = toPlain(analyticalData.monthly) || {};
//   const daily   = toPlain(analyticalData.daily)   || {};
//   const summary = toPlain(analyticalData.summary) || {};

//   // --- Pre-compute all derived values so AI does zero arithmetic ---

//   const allTimePl        = summary.totalPl   ?? null;
//   const allTimeStake     = summary.totalStake ?? null;
//   const allTimeBetCount  = summary.betCount   ?? null;
//   const allTimeWinCount  = summary.winCount   ?? null;
//   const allTimeLossCount = summary.lossCount  ?? null;
//   const allTimeWinRate   = summary.winRate    != null ? (summary.winRate * 100) : null;
//   const allTimeRoi       = summary.roi        != null ? (summary.roi * 100)     : null;

//   const monthlyPl        = monthly.pl         ?? null;
//   const monthlyStake     = monthly.totalStake ?? null;
//   const monthlyBetCount  = monthly.betCount   ?? null;
//   const monthlyRoi       = (monthlyStake > 0 && monthlyPl != null)
//     ? (monthlyPl / monthlyStake) * 100 : null;

//   const dailyPl          = daily.pl           ?? null;
//   const dailyStake       = daily.totalStake   ?? null;
//   const dailyBetCount    = daily.betCount     ?? null;
//   const dailyRoi         = (dailyStake > 0 && dailyPl != null)
//     ? (dailyPl / dailyStake) * 100 : null;

//   const performanceRules = matchedRules.filter(r => r.category === 'performance');
//   const behavioralRules  = matchedRules.filter(r => r.category === 'behavioral');

//   const recommendation = totalBetfairAdjustment !== 0
//     ? `${totalBetfairAdjustment > 0 ? '+' : ''}${totalBetfairAdjustment}% Betfair percentage adjustment`
//     : 'No adjustment needed';

//   // --- Build a fully labelled, human-readable context block ---
//   // The AI receives sentences, not raw JSON fields.

//   const performanceContext = {
//     all_time: {
//       net_result:      fmtPL(allTimePl),
//       is_profitable:   allTimePl != null ? allTimePl > 0 : null,
//       total_staked:    fmt(allTimeStake),
//       total_bets:      allTimeBetCount ?? 'not recorded',
//       bets_won:        allTimeWinCount  ?? 'not recorded',
//       bets_lost:       allTimeLossCount ?? 'not recorded',
//       win_rate:        allTimeWinRate != null ? fmtPct(allTimeWinRate, 1) : 'not recorded',
//       roi:             allTimeRoi     != null ? fmtPct(allTimeRoi, 2)     : 'not recorded',
//       roi_direction:   allTimeRoi != null ? (allTimeRoi > 0 ? 'positive' : allTimeRoi < 0 ? 'negative' : 'flat') : 'unknown',
//       betfair_cost:    fmt(summary.betfairCost),
//     },
//     last_30_days: {
//       net_result:      fmtPL(monthlyPl),
//       is_profitable:   monthlyPl != null ? monthlyPl > 0 : null,
//       total_staked:    fmt(monthlyStake),
//       total_bets:      monthlyBetCount ?? 'not recorded',
//       roi:             monthlyRoi != null ? fmtPct(monthlyRoi, 2) : 'not recorded',
//       roi_direction:   monthlyRoi != null ? (monthlyRoi > 0 ? 'positive' : monthlyRoi < 0 ? 'negative' : 'flat') : 'unknown',
//       trend_vs_alltime: (() => {
//         if (allTimeRoi == null || monthlyRoi == null) return 'insufficient data to compare';
//         if (monthlyRoi > allTimeRoi + 2) return 'improving vs all-time average';
//         if (monthlyRoi < allTimeRoi - 2) return 'declining vs all-time average';
//         return 'broadly in line with all-time average';
//       })()
//     },
//     today: {
//       net_result:  fmtPL(dailyPl),
//       total_staked: fmt(dailyStake),
//       total_bets:  dailyBetCount ?? 'not recorded',
//       roi:         dailyRoi != null ? fmtPct(dailyRoi, 2) : 'not recorded',
//     },
//     risk_rules_triggered: performanceRules.length === 0
//       ? []
//       : performanceRules.map(r => ({
//           rule_name:   r.ruleName,
//           explanation: r.explanation,
//           risk_score:  r.impact?.riskScore ?? 0
//         })),
//     rules_triggered_count: performanceRules.length,
//     recommendation,
//     recommendation_reason: totalBetfairAdjustment > 0
//       ? 'One or more performance risk rules were triggered indicating above-average profitability or win rate.'
//       : totalBetfairAdjustment < 0
//         ? 'User has sustained consistent losses; adjustment reduces platform cost to retain engagement.'
//         : 'No performance risk rules were triggered. Metrics are within normal thresholds.'
//   };

//   console.log('[explanationEngine] ✅ PERFORMANCE context built:');
//   console.log(JSON.stringify(performanceContext, null, 2));

//   const behavioralContext = {
//     all_time: {
//       total_bets:      allTimeBetCount  ?? 'not recorded',
//       net_result:      fmtPL(allTimePl),
//       risk_score:      summary.riskScore ?? 0,
//       last_seen:       summary.lastSeen  ?? 'not recorded',
//     },
//     last_30_days: {
//       net_result:  fmtPL(monthlyPl),
//       total_bets:  monthlyBetCount ?? 'not recorded',
//       total_staked: fmt(monthlyStake),
//     },
//     today: {
//       net_result:  fmtPL(dailyPl),
//       total_bets:  dailyBetCount ?? 'not recorded',
//     },
//     behavioral_signals_triggered: behavioralRules.length === 0
//       ? []
//       : behavioralRules.map(r => ({
//           signal_name: r.ruleName,
//           explanation: r.explanation
//         })),
//     signals_triggered_count: behavioralRules.length,
//   };

//   console.log('[explanationEngine] 🧠 Requesting PERFORMANCE AI Analysis...');
//   const performanceInsight = await aiService.generateAnalysis(
//     PERFORMANCE_SYSTEM_PROMPT,
//     performanceContext
//   );
//   console.log('[explanationEngine] ✅ PERFORMANCE AI Analysis received.');
//   console.log(performanceInsight);

//   console.log('[explanationEngine] 🧠 Requesting BEHAVIORAL AI Analysis...');
//   const behavioralInsight = await aiService.generateAnalysis(
//     BEHAVIORAL_SYSTEM_PROMPT,
//     behavioralContext
//   );
//   console.log('[explanationEngine] ✅ BEHAVIORAL AI Analysis received.');

//   return { performanceInsight, behavioralInsight };
// };


export const generateAnalysisDossier = async (ruleExecution, analyticalData = {}, mode = 'full') => {
  const { matchedRules, totalBetfairAdjustment } = ruleExecution;

  console.log('[explanationEngine] 🚀 Starting Dossier Generation...');

  const monthly = toPlain(analyticalData.monthly) || {};
  const daily = toPlain(analyticalData.daily) || {};
  const summary = toPlain(analyticalData.summary) || {};

  const allTimePl = summary.totalPl ?? null;
  const allTimeStake = summary.totalStake ?? null;
  const allTimeBetCount = summary.betCount ?? null;
  const allTimeWinCount = summary.winCount ?? null;
  const allTimeLossCount = summary.lossCount ?? null;
  const allTimeWinRate = summary.winRate != null ? (summary.winRate * 100) : null;
  const allTimeRoi = summary.roi != null ? (summary.roi * 100) : null;

  const monthlyPl = monthly.pl ?? null;
  const monthlyStake = monthly.totalStake ?? null;
  const monthlyBetCount = monthly.betCount ?? null;
  const monthlyRoi = (monthlyStake > 0 && monthlyPl != null)
    ? (monthlyPl / monthlyStake) * 100 : null;

  const dailyPl = daily.pl ?? null;
  const dailyStake = daily.totalStake ?? null;
  const dailyBetCount = daily.betCount ?? null;
  const dailyRoi = (dailyStake > 0 && dailyPl != null)
    ? (dailyPl / dailyStake) * 100 : null;

  const performanceRules = matchedRules.filter(r => r.category === 'performance');
  const behavioralRules = matchedRules.filter(r => r.category === 'behavioral');

  const recommendation = totalBetfairAdjustment !== 0
    ? `${totalBetfairAdjustment > 0 ? '+' : ''}${totalBetfairAdjustment}% Betfair percentage adjustment`
    : 'No adjustment needed';

  const recommendationReason = totalBetfairAdjustment > 0
    ? 'One or more performance risk rules were triggered indicating above-average profitability or win rate.'
    : totalBetfairAdjustment < 0
      ? 'User has sustained consistent losses; adjustment reduces platform cost to retain engagement.'
      : 'No performance risk rules were triggered. Metrics are within normal thresholds.';

  // Fetch sport-level breakdown for this user
  const sportRecords = await SportAnalytics.find({ userId: summary.userId ?? ruleExecution.userId })
    .lean();

  // Resolve sport names from Sport collection
  const sportIds = sportRecords.map(s => s.sportId).filter(Boolean);
  const sportDocs = await Sport.find({ _id: { $in: sportIds } }, 'name').lean();
  const sportNameMap = {};
  sportDocs.forEach(s => { sportNameMap[s._id.toString()] = s.name; });

  // Build enriched sport breakdown
  const sportBreakdown = sportRecords
    .map(s => {
      const roi = s.totalStake > 0 ? (s.pl / s.totalStake) * 100 : null;
      return {
        sport_name: sportNameMap[s.sportId?.toString()] ?? 'Unknown Sport',
        net_result: fmtPL(s.pl),
        is_profitable: s.pl > 0,
        total_bets: s.betCount ?? 0,
        back_bets: s.backCount ?? 0,
        lay_bets: s.layCount ?? 0,
        total_staked: fmt(s.totalStake),
        roi: roi != null ? fmtPct(roi, 2) : 'not recorded',
        roi_direction: roi != null ? (roi > 0 ? 'positive' : roi < 0 ? 'negative' : 'flat') : 'unknown',
      };
    })
    .sort((a, b) => b.total_bets - a.total_bets); // most active sport first

  // Derive summary labels so AI does zero reasoning
  const profitableSports = sportBreakdown.filter(s => s.is_profitable);
  const lossSports = sportBreakdown.filter(s => !s.is_profitable);

  const dominantSport = sportBreakdown[0] ?? null; // highest bet count

  const worstSport = sportBreakdown.length > 0
    ? [...sportBreakdown].sort((a, b) => {
      const roiA = a.roi === 'not recorded' ? 0 : parseFloat(a.roi);
      const roiB = b.roi === 'not recorded' ? 0 : parseFloat(b.roi);
      return roiA - roiB; // lowest ROI first
    })[0]
    : null;

  const sportSummaryLabels = {
    dominant_sport: dominantSport?.sport_name ?? 'not recorded',
    dominant_sport_bets: dominantSport?.total_bets ?? 'not recorded',
    dominant_sport_result: dominantSport?.net_result ?? 'not recorded',
    worst_sport: worstSport?.sport_name ?? 'not recorded',
    worst_sport_result: worstSport?.net_result ?? 'not recorded',
    worst_sport_roi: worstSport?.roi ?? 'not recorded',
    total_sports_profitable: profitableSports.length,
    total_sports_in_loss: lossSports.length,
  };

  // Build contexts only when needed
  const buildPerformanceContext = () => ({
    all_time: {
      net_result: fmtPL(allTimePl),
      is_profitable: allTimePl != null ? allTimePl > 0 : null,
      total_staked: fmt(allTimeStake),
      total_bets: allTimeBetCount ?? 'not recorded',
      bets_won: allTimeWinCount ?? 'not recorded',
      bets_lost: allTimeLossCount ?? 'not recorded',
      win_rate: allTimeWinRate != null ? fmtPct(allTimeWinRate, 1) : 'not recorded',
      roi: allTimeRoi != null ? fmtPct(allTimeRoi, 2) : 'not recorded',
      roi_direction: allTimeRoi != null
        ? (allTimeRoi > 0 ? 'positive' : allTimeRoi < 0 ? 'negative' : 'flat')
        : 'unknown',
      betfair_cost: fmt(summary.betfairCost),
    },
    last_30_days: {
      net_result: fmtPL(monthlyPl),
      is_profitable: monthlyPl != null ? monthlyPl > 0 : null,
      total_staked: fmt(monthlyStake),
      total_bets: monthlyBetCount ?? 'not recorded',
      roi: monthlyRoi != null ? fmtPct(monthlyRoi, 2) : 'not recorded',
      roi_direction: monthlyRoi != null
        ? (monthlyRoi > 0 ? 'positive' : monthlyRoi < 0 ? 'negative' : 'flat')
        : 'unknown',
      trend_vs_alltime: (() => {
        if (allTimeRoi == null || monthlyRoi == null) return 'insufficient data to compare';
        if (monthlyBetCount != null && monthlyBetCount < 5)
          return 'insufficient recent bets to determine trend (fewer than 5 this period)';
        if (monthlyRoi > allTimeRoi + 2) return 'improving vs all-time average';
        if (monthlyRoi < allTimeRoi - 2) return 'declining vs all-time average';
        return 'broadly in line with all-time average';
      })()
    },
    today: {
      net_result: fmtPL(dailyPl),
      total_staked: fmt(dailyStake),
      total_bets: dailyBetCount ?? 'not recorded',
      roi: dailyRoi != null ? fmtPct(dailyRoi, 2) : 'not recorded',
    },

    // Sport breakdown fields
    sport_breakdown: sportBreakdown,
    sport_summary: sportSummaryLabels,

    risk_rules_triggered: performanceRules.map(r => ({
      rule_name: r.ruleName,
      explanation: r.explanation,
      risk_score: r.impact?.riskScore ?? 0
    })),
    rules_triggered_count: performanceRules.length,
    recommendation,
    recommendation_reason: recommendationReason
  });

  const buildBehavioralContext = () => ({
    all_time: {
      total_bets: allTimeBetCount ?? 'not recorded',
      net_result: fmtPL(allTimePl),
      risk_score: summary.riskScore ?? 0,
      last_seen: summary.lastSeen ?? 'not recorded',
    },
    last_30_days: {
      net_result: fmtPL(monthlyPl),
      total_bets: monthlyBetCount ?? 'not recorded',
      total_staked: fmt(monthlyStake),
    },
    today: {
      net_result: fmtPL(dailyPl),
      total_bets: dailyBetCount ?? 'not recorded',
    },
    behavioral_signals_triggered: behavioralRules.map(r => ({
      signal_name: r.ruleName,
      explanation: r.explanation
    })),
    signals_triggered_count: behavioralRules.length,
  });

  // --- Run only what the mode requires ---
  let performanceInsight = null;
  let behavioralInsight = null;

  if (mode === 'performance' || mode === 'full') {
    const ctx = buildPerformanceContext();
    console.log('[explanationEngine] ✅ PERFORMANCE context built:');
    console.log(JSON.stringify(ctx, null, 2));
    console.log('[explanationEngine] 🧠 Requesting PERFORMANCE AI Analysis...');
    performanceInsight = await aiService.generateAnalysis(PERFORMANCE_SYSTEM_PROMPT, ctx);
    console.log('[explanationEngine] ✅ PERFORMANCE AI Analysis received.');
  }

  if (mode === 'behavioral' || mode === 'full') {
    const ctx = buildBehavioralContext();
    console.log('[explanationEngine] ✅ BEHAVIORAL context built:');
    console.log(JSON.stringify(ctx, null, 2));
    console.log('[explanationEngine] 🧠 Requesting BEHAVIORAL AI Analysis...');
    behavioralInsight = await aiService.generateAnalysis(BEHAVIORAL_SYSTEM_PROMPT, ctx);
    console.log('[explanationEngine] ✅ BEHAVIORAL AI Analysis received.');
  }

  return { performanceInsight, behavioralInsight };
};