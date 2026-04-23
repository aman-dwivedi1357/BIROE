/**
 * Calculates a consolidated risk score for a user.
 * @param {Object} user - UserAggregate object
 * @param {Array} insights - Array of UserInsight objects
 * @returns {number} - Consolidate risk score (0-100)
 */
export const calculateRiskScore = (user, insights) => {
  let score = 0;

  // Base score from financial metrics
  if (user.roi > 50) score += 20;
  if (user.totalStake > 100000) score += 15;
  if (user.winRate > 60) score += 10;
  if (user.totalPl < -50000) score += 10; // Loss chasing risk could be here

  // Adjust score based on insights/triggered rules
  insights.forEach(insight => {
    if (!insight.resolved) {
      switch (insight.severity) {
        case 'critical': score += 40; break;
        case 'high': score += 20; break;
        case 'medium': score += 10; break;
        case 'low': score += 5; break;
      }
    }
  });

  return Math.min(score, 100);
};

export const determineBehaviorProfile = (user) => {
  if (user.roi > 20 && user.betCount > 50) return 'SHARP_BETTOR';
  if (user.totalStake > 500000) return 'WHALE';
  if (user.winRate < 30 && user.totalStake > 10000) return 'LOSING_STREAK';
  if (user.totalPl > 100000) return 'HIGH_YIELD_PROFESSIONAL';
  
  return 'CASUAL_PLAYER';
};
