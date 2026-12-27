import { test } from 'vitest';
import assert from 'node:assert/strict';
import { defaultPreferences, moods, places, plans, recommendPlans, evaluatePlan, getPlanPlaces, routeLegs, budgetOptions } from '../src/mockData.js';
import { sessionStatus, conditionsKey } from '../src/planSession.js';
const query = (extra = {}) => recommendPlans({ mood:'study', budget:2, preferences:defaultPreferences, ...extra });
const byId = (id, extra={}) => query(extra).find(p=>p.id===id);

test('every mood has an affordable matching plan at a 4 euro budget',()=>{
  for(const mood of moods) assert.ok(query({mood:mood.id,budget:1}).some(p=>p.mood===mood.id),mood.id);
});
test('recommendations enforce actual price, walking and time limits',()=>{
  for(const budget of budgetOptions) for(const gapMinutes of [30,45,60,90,150]) {
    const result=query({budget:budget.id,gapMinutes});
    assert.ok(result.every(p=>p.price<=budget.max && p.walking<=10 && p.duration<=gapMinutes+5));
    assert.ok(result.every(p=>p.buffer===gapMinutes-p.duration));
  }
});
test('buying food excludes brought lunch, and a purchased meal ranks first',()=>{
  const result=query({mood:'food'});
  assert.ok(!result.some(p=>p.id==='p10'));
  assert.equal(result[0].mood,'food');
  assert.ok(result[0].price>0 && result[0].price<=8);
});
test('having food promotes brought lunch to first',()=>{
  assert.equal(query({mood:'food',hasFood:true})[0].id,'p10');
});
test('free food has no fabricated purchasable meal',()=>{
  assert.ok(!query({mood:'food',budget:0}).some(p=>p.mood==='food'));
  assert.equal(query({mood:'food',budget:0,hasFood:true})[0].id,'p10');
});
test('irrelevant study plans never score 80 percent in a food search',()=>{
  assert.ok(query({mood:'food',gapMinutes:150}).filter(p=>p.mood!=='food').every(p=>p.score<80));
});
test('quiet preference does not penalize food recommendations',()=>{
  assert.equal(byId('p5',{mood:'food'}).score,byId('p5',{mood:'food',preferences:{...defaultPreferences,quietPlaces:false}}).score);
});
test('high crowd adds 12 minutes and reduces both score and buffer',()=>{
  const high=byId('p5',{mood:'food'}), low=byId('p5',{mood:'food',crowdOverrides:{food:'low'}});
  assert.equal(high.waiting-low.waiting,12);
  assert.equal(low.buffer-high.buffer,12);
  assert.ok(high.score<low.score);
  assert.equal(high.returnMinute-low.returnMinute,12);
});
test('moderate crowd adds five minutes once per unique stop',()=>{
  assert.equal(byId('p7').waiting,5);
  const p=evaluatePlan(plans.find(p=>p.id==='p6'),{crowdOverrides:{quiet:'medium'}});
  assert.equal(p.waiting,5);
});
test('quiet moods penalize high crowd more strongly',()=>{
  const study=query({gapMinutes:150}).find(p=>p.id==='p1');
  const food=query({mood:'food',gapMinutes:150}).find(p=>p.id==='p1');
  assert.equal(study.factors.find(f=>f.text.startsWith('Συνωστισμός')).points,-15);
  assert.equal(food.factors.find(f=>f.text.startsWith('Συνωστισμός')).points,-8);
});
test('short gaps apply an extra wait penalty',()=>{
  const long=byId('p9',{gapMinutes:90});
  const short=byId('p9',{gapMinutes:70});
  assert.ok(short.score<long.score);
  assert.ok(short.factors.some(f=>f.text.includes('μικρό κενό')));
});
test('crowd avoidance excludes high occupancy routes',()=>{
  const filtered=query({avoidCrowds:true,gapMinutes:150});
  assert.ok(filtered.length>0);
  assert.ok(filtered.every(p=>!getPlanPlaces(p).some(s=>s.crowd==='high')));
});
test('skip removes exactly one suggestion and scores are ordered and explainable',()=>{
  const result=query();
  assert.equal(query({skippedIds:[result[0].id]}).length,result.length-1);
  assert.ok(result.every((p,i)=>p.score>=0 && p.score<=99 && (!i||result[i-1].score>=p.score)));
  assert.ok(result.every(p=>p.factors.reduce((sum,f)=>sum+f.points,0)===p.score));
});
test('raising walking limit from 10 to 20 adds three distant plans',()=>{
  const short=query(),long=query({preferences:{...defaultPreferences,maxWalking:20}});
  for(const id of ['p13','p14','p15']) { assert.ok(!short.some(p=>p.id===id)); assert.ok(long.some(p=>p.id===id)); }
});
test('changing gap duration recalculates eligibility and buffer',()=>{
  assert.ok(query({gapMinutes:45}).length<query({gapMinutes:150}).length);
  assert.equal(byId('p12',{gapMinutes:60}).buffer,25);
  assert.equal(byId('p12',{gapMinutes:90}).buffer,55);
});
test('map route uses selected plan stop order, deduplicating repeated stops',()=>{
  assert.deepEqual(getPlanPlaces(plans.find(p=>p.id==='p5')).map(p=>p.id),['food','park']);
  assert.deepEqual(getPlanPlaces(plans.find(p=>p.id==='p10')).map(p=>p.id),['park']);
});
test('catalogue references and timelines agree with travel, waiting and stay',()=>{
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  assert.ok(plans.length>=10);
  for(const plan of plans) {
    assert.ok(plan.activities.every(a=>places.some(p=>p.id===a.placeId)));
    const p=evaluatePlan(plan);
    assert.equal(routeLegs(plan).reduce((a,b)=>a+b,0),p.travelMinutes);
    assert.equal(p.duration,p.travelMinutes+p.waiting+p.stay);
    assert.equal(p.timeline.at(-1).time,p.returnMinute);
    assert.equal(p.returnMinute-p.startMinute,p.duration);
    assert.equal(p.returnMinute-p.departure,p.legs.at(-1));
    assert.ok(p.timeline.every((t,i)=>!i||t.time>=p.timeline[i-1].time));
  }
});
test('elapsed time shifts departure and reduces remaining feasible time',()=>{
  const p=byId('p12',{startMinute:735,gapMinutes:75});
  assert.equal(p.returnMinute,770);
  assert.equal(p.buffer,40);
});
test('low energy rewards a nearby quiet plan and penalizes long walking',()=>{
  assert.ok(byId('p2',{energy:'low'}).score>=byId('p2').score);
  assert.ok(byId('p15',{energy:'low',preferences:{...defaultPreferences,maxWalking:20}}).score<byId('p15',{preferences:{...defaultPreferences,maxWalking:20}}).score);
});
test('session reminder starts ten minutes before departure and expiry wins',()=>{
  const p=byId('p2');
  const threshold=p.departure-720-10;
  assert.equal(sessionStatus(p,threshold-0.01,90,true),'active');
  assert.equal(sessionStatus(p,threshold,90,true),'reminder');
  assert.equal(sessionStatus(p,threshold,90,false),'active');
  assert.equal(sessionStatus(p,90,90,true),'expired');
  assert.equal(sessionStatus(null,90,90,true),'idle');
});
test('condition key detects temporary and durable plan-affecting changes',()=>{
  const base={mood:'study',budget:2,gapMinutes:90,hasFood:false,energy:'medium',avoidCrowds:false,preferences:defaultPreferences};
  for(const change of [{mood:'food'},{budget:1},{gapMinutes:60},{hasFood:true},{energy:'low'},{avoidCrowds:true},{preferences:{...defaultPreferences,maxWalking:20}}]) assert.notEqual(conditionsKey(base),conditionsKey({...base,...change}));
  assert.equal(conditionsKey(base),conditionsKey({...base,preferences:{...defaultPreferences,notifications:false}}));
});
