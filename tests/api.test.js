import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  DEFAULT_STUDENT_PROFILE,
  PROFILE_API_KEYS,
  adaptPlacesForUi,
  adaptRecommendationForUi,
  buildRecommendationPayload,
  clampEnergyPercent,
  energyBandMeta,
  energyBarColor,
  energyPercentToBand,
  normalizeProfile,
  pickApiProfile,
  resolveTimingState,
} from '../src/api.js';
import { conditionsKey, sessionStatus } from '../src/planSession.js';

test('normalizeProfile migrates legacy V2 preferences and clamps bounds', () => {
  const migrated = normalizeProfile({ maxWalking: 18, quietPlaces: false, study_year: 9, pref_study: 0 });
  assert.equal(migrated.max_walk_min, 18);
  assert.equal(migrated.prefers_quiet, 2);
  assert.equal(migrated.study_year, DEFAULT_STUDENT_PROFILE.study_year);
  assert.equal(migrated.pref_study, 1);
});

test('pickApiProfile strips UI-only fields for Pydantic extra="forbid"', () => {
  const clean = pickApiProfile({
    ...DEFAULT_STUDENT_PROFILE,
    quiet_only: true,
    notifications: false,
    extraField: 'should-not-leak',
  });
  assert.deepEqual(Object.keys(clean).sort(), [...PROFILE_API_KEYS].sort());
  assert.equal('notifications' in clean, false);
  assert.equal('quiet_only' in clean, false);
});

test('resolveTimingState supports presets and clamps out-of-hours live clock to 08..21', () => {
  const peak = resolveTimingState({ mode: 'peak', day_of_week: 2, hour_of_day: 12, minute: 30, is_exam_period: 0 });
  assert.equal(peak.day_of_week, 2);
  assert.equal(peak.hour_of_day, 12);
  assert.equal(peak.startMinute, 750);
  assert.equal(peak.clampedLiveHour, false);

  // 2026-12-27T01:15:00Z is 03:15 in Athens (Sunday -> Python day 6, clamped to 08:00)
  const nightMs = Date.parse('2026-12-27T01:15:00Z');
  const liveNight = resolveTimingState({ mode: 'live', is_exam_period: 1 }, nightMs);
  assert.equal(liveNight.day_of_week, 6);
  assert.equal(liveNight.hour_of_day, 8);
  assert.equal(liveNight.is_exam_period, 1);
  assert.equal(liveNight.clampedLiveHour, true);
});

test('buildRecommendationPayload enforces backend schema limits and contains no unexpected keys', () => {
  const timing = { day_of_week: 1, hour_of_day: 13, is_exam_period: 0 };
  const payload = buildRecommendationPayload({
    profile: { ...DEFAULT_STUDENT_PROFILE, quiet_only: true, notifications: true },
    timing,
    gapMinutes: 25, // clamped to >=30 for backend validation
    sessionBudgetEur: 8,
    mood: 'coffee',
    energy: 'low',
    hasFood: true,
    avoidCrowds: true,
    categoryOnly: true,
    skippedIds: ['aueb-coffee-1'],
    topN: 20,
  });
  assert.equal(payload.gap_duration_min, 30);
  assert.equal(payload.energy_level, 1);
  assert.equal(payload.has_food_from_home, 1);
  assert.equal(payload.avoid_crowds, true);
  assert.equal(payload.quiet_only, true);
  assert.equal(payload.category_only, true);
  assert.equal('notifications' in payload, false);
});

test('adaptPlacesForUi and adaptRecommendationForUi build coherent timeline and departure times', () => {
  const placesRes = {
    source: { attribution: 'OSM' },
    universities: { aueb: { name: 'ΟΠΑ', lat: 37.9941, lon: 23.7324, osm_url: 'https://osm.org' } },
    places: [
      {
        place_id: 'p-cafe',
        university: 'aueb',
        name: "Francy's",
        place_type: 'cafe',
        osm_type: 'cafe',
        lat: 37.9945,
        lon: 23.7321,
        walk_from_campus_min: 2,
        straight_distance_m: 42,
        address: 'Πατησίων 82',
        opening_hours: null,
        internet_access: null,
        cuisine: 'coffee_shop',
        maps_url: 'https://maps.google.com',
        osm_url: 'https://osm.org/1',
      },
    ],
  };
  const { places } = adaptPlacesForUi(placesRes, {
    'p-cafe': { place_id: 'p-cafe', crowd_level: 'high', wait_minutes: 9 },
  });
  assert.equal(places[0].crowd, 'high');
  assert.equal(places[0].waitMinutes, 9);

  const uiPlan = adaptRecommendationForUi(
    {
      plan_id: 'aueb-coffee-p-cafe',
      university: 'aueb',
      title: "Διάλειμμα για καφέ · Francy's",
      plan_category: 'coffee',
      plan_cost_eur: 3,
      plan_walk_min: 2,
      total_walk_min: 4,
      walk_legs_min: [2, 2],
      requires_food_from_home: false,
      plan_is_quiet: 0,
      plan_has_wifi: 0,
      stops: [{ place_id: 'p-cafe', name: "Francy's", stay_min: 20, cost_eur: 3, crowd_level: 'high', wait_minutes: 9 }],
      crowd_level: 'high',
      wait_minutes: 9,
      base_duration_min: 24,
      plan_duration_min: 33,
      buffer_min: 27,
      match_score: 88.4,
      explanation: 'Σταθμισμένη αποδοχή 88.4%',
    },
    {
      placesById: { 'p-cafe': places[0] },
      campusName: 'ΟΠΑ',
      startMinute: 750,
      gapMinutes: 60,
    },
  );

  assert.equal(uiPlan.score, 88);
  assert.equal(uiPlan.duration, 33);
  assert.equal(uiPlan.buffer, 27);
  assert.equal(uiPlan.returnMinute, 783);
  assert.equal(uiPlan.departure, 781);
  assert.equal(sessionStatus(uiPlan, 21, 60, true), 'reminder');
  assert.equal(uiPlan.userExplanation.includes('CART'), false);
  assert.equal(uiPlan.userExplanation.includes('k-NN'), false);
  assert.equal(uiPlan.timeline[1].label.includes('CART'), false);
});

test('energy percentage slider maps 0..100 to bands and smooth green-to-red HSL colors', () => {
  assert.equal(clampEnergyPercent(-10), 0);
  assert.equal(clampEnergyPercent(120), 100);
  assert.equal(energyPercentToBand(15), 'low');
  assert.equal(energyPercentToBand(50), 'medium');
  assert.equal(energyPercentToBand(85), 'high');

  assert.equal(energyBarColor(100), 'hsl(145, 74%, 41%)');
  assert.equal(energyBarColor(50), 'hsl(45, 84%, 48%)');
  assert.equal(energyBarColor(0), 'hsl(0, 84%, 48%)');

  assert.equal(energyBandMeta(20).levelInt, 1);
  assert.equal(energyBandMeta(55).levelInt, 2);
  assert.equal(energyBandMeta(90).levelInt, 3);

  const timing = { day_of_week: 2, hour_of_day: 12, is_exam_period: 0 };
  const highPayload = buildRecommendationPayload({
    profile: DEFAULT_STUDENT_PROFILE,
    timing,
    gapMinutes: 90,
    sessionBudgetEur: 8,
    mood: 'study',
    energy: 88,
    hasFood: false,
    avoidCrowds: false,
  });
  assert.equal(highPayload.energy_level, 3);
});

test('conditionsKey tracks V3 profile and timing changes while ignoring notifications', () => {
  const timing = { day_of_week: 2, hour_of_day: 12, is_exam_period: 0 };
  const base = {
    mood: 'study',
    budget: 2,
    gapMinutes: 90,
    hasFood: false,
    energy: 'medium',
    avoidCrowds: false,
    categoryOnly: false,
    timing,
    preferences: DEFAULT_STUDENT_PROFILE,
  };
  assert.notEqual(
    conditionsKey(base),
    conditionsKey({ ...base, preferences: { ...DEFAULT_STUDENT_PROFILE, university: 'unipi' } }),
  );
  assert.notEqual(
    conditionsKey(base),
    conditionsKey({ ...base, timing: { ...timing, is_exam_period: 1 } }),
  );
  assert.equal(
    conditionsKey(base),
    conditionsKey({ ...base, preferences: { ...DEFAULT_STUDENT_PROFILE, notifications: false } }),
  );
});
