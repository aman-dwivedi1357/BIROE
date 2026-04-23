/**
 * Normalizes and calculates metrics for a batch of events.
 * Converts all amounts to INR and calculates costs.
 */
export const calculateMetrics = (events) => {
  return events.map(event => {
    if (event._topic !== 'bet-events') return event;

    // INR Conversion
    const currencyVal = parseFloat(event.currency?.value || 1);
    const stakeINR = (event.stake || 0) / currencyVal;
    const plINR = (event.pl || 0) / currencyVal;
    const liabilityINR = (event.liability || 0) / currencyVal;

    // Betfair Cost Calculation
    const betfairCostINR = stakeINR * ((event.betFairPercentage || 0) / 100);

    return {
      ...event,
      stakeINR,
      plINR,
      liabilityINR,
      betfairCostINR,
      // Pass-through metadata for hierarchy
      marketId: event.marketId,
      eventId: event.eventId,
      leagueId: event.leagueId,
      sportId: event.sportId,
      selectionType: event.selectionType,
      createdAt: event.createdAt ? new Date(event.createdAt) : new Date()
    };
  });
};
