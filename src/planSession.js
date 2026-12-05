
export function sessionStatus(plan, elapsedMinutes, gapMinutes, enabled) {
  if (!plan) return 'idle';
  if (elapsedMinutes >= gapMinutes) return 'expired';
  if (enabled && 720 + elapsedMinutes >= plan.departure - 10) return 'reminder';
  return 'active';
}
export function conditionsKey({ mood, budget, gapMinutes, hasFood, energy, avoidCrowds, preferences }) {
  return JSON.stringify([mood, budget, gapMinutes, hasFood, energy, avoidCrowds, preferences.quietPlaces, preferences.maxWalking]);
}
