export function sessionStatus(plan, elapsedMinutes, gapMinutes, enabled) {
  if (!plan) return 'idle';
  if (elapsedMinutes >= gapMinutes) return 'expired';
  const baseStart = plan.startMinute ?? 720;
  if (enabled && baseStart + elapsedMinutes >= plan.departure - 10) return 'reminder';
  return 'active';
}

export function conditionsKey({
  mood,
  budget,
  gapMinutes,
  hasFood,
  energy,
  avoidCrowds,
  categoryOnly = false,
  timing = null,
  preferences = {},
}) {
  return JSON.stringify([
    mood,
    budget,
    gapMinutes,
    hasFood,
    energy,
    avoidCrowds,
    categoryOnly,
    timing?.day_of_week ?? null,
    timing?.hour_of_day ?? null,
    timing?.is_exam_period ?? 0,
    preferences.quietPlaces ?? null,
    preferences.maxWalking ?? null,
    preferences.university ?? null,
    preferences.study_year ?? null,
    preferences.typical_budget_eur ?? null,
    preferences.max_walk_min ?? null,
    preferences.prefers_quiet ?? null,
    preferences.crowd_tolerance ?? null,
    preferences.social_pref ?? null,
    preferences.brings_food_often ?? null,
    preferences.needs_wifi_power ?? null,
    preferences.quiet_only ?? null,
    preferences.pref_study ?? null,
    preferences.pref_coffee ?? null,
    preferences.pref_food ?? null,
    preferences.pref_relax ?? null,
  ]);
}
