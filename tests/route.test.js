import { test, expect } from 'vitest';
import { adaptPlacesForUi, chatPlanForAction } from '../src/api.js';
import { campusRoute } from '../src/route.js';
import catalogue from '../data/places.json';
import plans from '../data/plans.json';

test('all four campuses, places and plans have working, ordered round-trip coordinates', () => {
  expect(Object.keys(catalogue.universities)).toHaveLength(4);
  for (const [university, school] of Object.entries(catalogue.universities)) {
    const { places, campus } = adaptPlacesForUi({
      places: catalogue.places.filter(p => p.university === university),
      universities: { [university]: school },
    });
    for (const p of places) {
      expect(new URL(p.maps_url).searchParams.get('query')).toBe([p.lat, p.lon].join(','));
      expect(p.crowd).toBeUndefined();
    }
    const localPlans = plans.plans.filter(p => p.university === university);
    expect(localPlans.length).toBeGreaterThan(0);
    for (const plan of localPlans) {
      const route = campusRoute(campus, places, plan);
      const params = new URL(route.url).searchParams;
      expect(route.stops.map(p => p.id)).toEqual(plan.stops.map(s => s.place_id));
      expect(route.points).toHaveLength(plan.stops.length + 2);
      expect(params.get('travelmode')).toBe('walking');
      expect(params.get('origin')).toBe([school.lat, school.lon].join(','));
      expect(params.get('destination')).toBe(params.get('origin'));
      expect(params.get('waypoints')).toBe(route.stops.map(p => [p.lat, p.lon].join(',')).join('|'));
    }
  }
});

test('missing stops or coordinates never produce a partial route', () => {
  const campus = catalogue.universities.aueb;
  const plan = { stops: [{ place_id: 'p' }] };
  expect(campusRoute(null, [], plan)).toBeNull();
  expect(campusRoute(campus, [], plan)).toBeNull();
  expect(campusRoute(campus, [{ id: 'p', lat: NaN, lon: 23 }], plan)).toBeNull();
  expect(campusRoute(campus, [], null)).toBeNull();
});

const example = {
  university: 'aueb', plan_id: 'coffee', plan_category: 'coffee',
  stops: [{ name: 'Cafe', place_id: 'p', stay_min: 20, wait_minutes: 3 }],
  walk_legs_min: [2, 2], plan_duration_min: 27, wait_minutes: 3, match_score: 78,
};
const reply = {
  context: { university: 'aueb', gap_duration_min: 55, hour_of_day: 16 },
  recommendations: [{ ...example, plan_id: 'other' }, example],
};
test('chat actions respect the returned ID, duration and typed clock time', () => {
  const plan = chatPlanForAction(reply, { plan_id: 'coffee' }, { message: 'kafe 16:45', startMinute: 720 });
  expect(plan.id).toBe('coffee');
  expect(plan.buffer).toBe(28);
  expect(plan.startMinute).toBe(1005);
  expect(plan.returnMinute).toBe(1032);
});

test('a chat request without a clock keeps the current minutes', () => {
  const plan = chatPlanForAction(reply, { plan_id: 'coffee' }, { message: 'καφέ', startMinute: 970 });
  expect(plan.startMinute).toBe(970);
});

test('invalid chat actions never substitute another recommendation', () => {
  expect(chatPlanForAction(reply, { plan_id: 'missing' }, {})).toBeNull();
  const wrongCampus = { ...reply, context: { ...reply.context, university: 'unipi' } };
  expect(chatPlanForAction(wrongCampus, { plan_id: 'coffee' }, {})).toBeNull();
});
