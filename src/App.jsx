import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_STUDENT_PROFILE,
  TIME_PRESETS,
  UNIVERSITIES,
  adaptPlacesForUi,
  adaptRecommendationForUi,
  buildRecommendationPayload,
  clampEnergyPercent,
  energyPercentToBand,
  fetchCrowdPrediction,
  fetchPersona,
  fetchPlaces,
  fetchRecommendations,
  normalizeProfile,
  resolveTimingState,
} from './api.js';
import { DEFAULT_SCHEDULES_BY_UNI, normalizeStoredSchedules } from './schedule.js';
import { budgetOptions, timeLabel } from './mockData.js';
import { sharePlanMessage } from './sharing.js';
import { sessionStatus, conditionsKey } from './planSession.js';
import { AppHeader, BottomNav } from './components/UI.jsx';
import ChatbotDemo from './components/ChatbotDemo.jsx';
import PlanCard, { getPlanStopNames } from './components/PlanCard.jsx';
import Dashboard from './screens/Dashboard.jsx';
import Recommendations from './screens/Recommendations.jsx';
import Profile from './screens/Profile.jsx';

const MapView = React.lazy(() => import('./screens/MapView.jsx'));

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function readTheme() {
  try {
    return localStorage.getItem('unigap-theme') === 'dark';
  } catch {
    return false;
  }
}

function budgetIndexForEur(eur) {
  const found = budgetOptions.find(b => b.max === eur);
  return found ? found.id : 2;
}

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [dark, setDark] = useState(readTheme);
  const [profile, setProfile] = useState(() =>
    normalizeProfile(readStorage('unigap-profile-v3', readStorage('unigap-preferences', {}))),
  );
  const [schedulesByUni, setSchedulesByUni] = useState(() =>
    normalizeStoredSchedules(readStorage('unigap-schedules-v3', null)),
  );
  const [mood, setMood] = useState('study');
  const [budget, setBudget] = useState(() => budgetIndexForEur(profile.typical_budget_eur));
  const [gapMinutes, setGapMinutes] = useState(90);
  const [hasFood, setHasFood] = useState(() => Boolean(profile.brings_food_often));
  const [energyPercent, setEnergyPercent] = useState(65);
  const energyBand = energyPercentToBand(energyPercent);
  const [avoidCrowds, setAvoidCrowds] = useState(false);
  const [categoryOnly, setCategoryOnly] = useState(false);
  const [skippedIds, setSkippedIds] = useState([]);

  const [timeSim, setTimeSim] = useState({
    mode: 'live',
    day_of_week: 2,
    hour_of_day: 12,
    minute: 30,
    is_exam_period: 0,
  });

  const [placesPayload, setPlacesPayload] = useState(null);
  const [crowdByPlaceId, setCrowdByPlaceId] = useState({});
  const [rawRecommendations, setRawRecommendations] = useState([]);
  const [persona, setPersona] = useState(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [personaLoading, setPersonaLoading] = useState(false);
  const [services, setServices] = useState({ places: true, plans: true, persona: true });
  const backendOnline = services.places && services.plans && services.persona;
  const report = useCallback((service, ok) => {
    setServices(prev => prev[service] === ok ? prev : { ...prev, [service]: ok });
  }, []);
  const [retryTick, setRetryTick] = useState(0);

  const [acceptedPlan, setAcceptedPlan] = useState(null);
  const [acceptedConditions, setAcceptedConditions] = useState('');
  const [chatPlan, setChatPlan] = useState(null);
  const [mapPlan, setMapPlan] = useState(null);
  const [toast, setToast] = useState(null);
  const [shareText, setShareText] = useState('');

  const [epoch, setEpoch] = useState(Date.now);
  const [now, setNow] = useState(Date.now);
  const elapsed = Math.max(0, (now - epoch) / 60000);
  const elapsedMinute = Math.floor(elapsed);
  const remaining = Math.max(0, gapMinutes - elapsedMinute);

  const activeElapsed = acceptedPlan ? Math.max(0, (now - acceptedPlan.acceptedAt) / 60000) : 0;
  const scrollRef = useRef(null);
  const reminderSent = useRef(null);
  const shareDialog = useRef(null);
  const shareOrigin = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('unigap-theme', dark ? 'dark' : 'light');
    } catch {}
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem('unigap-profile-v3', JSON.stringify(profile));
    } catch {}
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem('unigap-schedules-v3', JSON.stringify(schedulesByUni));
    } catch {}
  }, [schedulesByUni]);

  useEffect(() => {
    if (!toast || toast.reminder) return;
    const timer = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Ώρα αναφοράς (Live Αθήνας ή επιλεγμένη προσομοίωση)
  const baseTiming = useMemo(
    () => resolveTimingState(timeSim, now),
    [
      timeSim,
      // Σε live mode ανανεώνουμε το λεπτό μόνο όταν αλλάζει το τρέχον λεπτό
      Math.floor(now / 60000),
    ],
  );

  const activeCampus = useMemo(
    () => UNIVERSITIES.find(u => u.id === profile.university) ?? UNIVERSITIES[0],
    [profile.university],
  );

  useEffect(() => {
    const status = sessionStatus(acceptedPlan, activeElapsed, acceptedPlan?.gapMinutes, profile.notifications);
    if (status === 'expired') {
      setAcceptedPlan(null);
      setMapPlan(null);
      setToast({ text: 'Το κενό ολοκληρώθηκε. Καλή συνέχεια στο μάθημα!' });
    } else if (status === 'reminder' && reminderSent.current !== acceptedPlan.id) {
      reminderSent.current = acceptedPlan.id;
      setToast({
        text: `Ώρα επιστροφής: αναχώρησε στις ${timeLabel(acceptedPlan.departure)} για το ${acceptedPlan.campusName}.`,
        map: true,
        reminder: true,
      });
    }
  }, [acceptedPlan, activeElapsed, profile.notifications]);

  // 1. Φόρτωση χώρων OSM + προβλέψεων CART για όλους τους χώρους της επιλεγμένης σχολής
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const data = await fetchPlaces(profile.university, controller.signal);
        if (controller.signal.aborted) return;
        setPlacesPayload(data);

        const crowdEntries = await Promise.all(
          (data.places ?? []).map(async p => {
            const pred = await fetchCrowdPrediction(
              {
                place_id: p.place_id,
                day_of_week: baseTiming.day_of_week,
                hour_of_day: baseTiming.hour_of_day,
                is_exam_period: baseTiming.is_exam_period,
              },
              controller.signal,
            );
            return [p.place_id, pred];
          }),
        );
        if (controller.signal.aborted) return;
        setCrowdByPlaceId(Object.fromEntries(crowdEntries));
        report('places', true);
      } catch (err) {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setCrowdByPlaceId({});
        report('places', false);
      }
    })();
    return () => controller.abort();
  }, [
    profile.university,
    baseTiming.day_of_week,
    baseTiming.hour_of_day,
    baseTiming.is_exam_period,
    retryTick,
    report,
  ]);

  // 2. Φόρτωση Φοιτητικής Persona (K-Means)
  useEffect(() => {
    const controller = new AbortController();
    setPersonaLoading(true);
    fetchPersona(profile, controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;
        setPersona(data);
        report('persona', true);
      })
      .catch(err => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setPersona(null);
        report('persona', false);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPersonaLoading(false);
      });
    return () => controller.abort();
  }, [
    profile.university,
    profile.study_year,
    profile.typical_budget_eur,
    profile.max_walk_min,
    profile.prefers_quiet,
    profile.crowd_tolerance,
    profile.social_pref,
    profile.brings_food_often,
    profile.needs_wifi_power,
    profile.pref_study,
    profile.pref_coffee,
    profile.pref_food,
    profile.pref_relax,
    retryTick,
    report,
  ]);

  // 3. Φόρτωση Προτάσεων Πλάνων (CART + k-NN)
  const sessionBudgetEur = budgetOptions.find(b => b.id === budget)?.max ?? 8;

  const payload = useMemo(() => buildRecommendationPayload({
    profile,
    timing: baseTiming,
    gapMinutes: Math.max(30, remaining),
    sessionBudgetEur,
    mood,
    energy: energyBand,
    hasFood,
    avoidCrowds,
    categoryOnly,
    skippedIds,
    topN: 20,
  }), [profile, baseTiming, remaining, sessionBudgetEur, mood, energyBand, hasFood, avoidCrowds, categoryOnly, skippedIds]);

  useEffect(() => {
    if (remaining < 10) {
      setRawRecommendations([]);
      setLoadingPlans(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoadingPlans(true);
    fetchRecommendations(payload, controller.signal)
      .then(res => {
        if (controller.signal.aborted) return;
        const feasible = (res.recommendations ?? []).filter(r => r.plan_duration_min <= remaining);
        setRawRecommendations(feasible);
        report('plans', true);
      })
      .catch(err => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setRawRecommendations([]);
        report('plans', false);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPlans(false);
      });

    return () => controller.abort();
  }, [payload, remaining, retryTick, report]);

  const { places: uiPlaces, campus } = useMemo(
    () => adaptPlacesForUi(placesPayload, crowdByPlaceId),
    [placesPayload, crowdByPlaceId],
  );

  const placesById = useMemo(
    () => Object.fromEntries(uiPlaces.map(p => [p.id, p])),
    [uiPlaces],
  );

  const currentStartMinute = baseTiming.startMinute + (baseTiming.mode === 'live' ? 0 : elapsedMinute);

  const recommendations = useMemo(
    () =>
      rawRecommendations.map(rec =>
        adaptRecommendationForUi(rec, {
          placesById,
          campusName: activeCampus.shortName,
          startMinute: currentStartMinute,
          gapMinutes: remaining,
        }),
      ),
    [rawRecommendations, placesById, activeCampus.shortName, currentStartMinute, remaining],
  );

  const key = conditionsKey({
    mood,
    budget,
    gapMinutes,
    hasFood,
    energy: energyBand,
    avoidCrowds,
    categoryOnly,
    timing: baseTiming,
    preferences: profile,
  });

  const navigate = next => {
    setTab(next);
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
        scrollRef.current.focus();
      }
    });
  };

  const change = setter => value => {
    setter(value);
    setSkippedIds([]);
  };

  const handleEnergyChange = nextValue => {
    const clamped = clampEnergyPercent(nextValue);
    const nextBand = energyPercentToBand(clamped);
    setEnergyPercent(clamped);
    if (nextBand !== energyBand) {
      setSkippedIds([]);
    }
  };

  const handleProfileChange = useCallback(
    nextRaw => {
      const next = normalizeProfile(nextRaw);
      const prev = profile;
      if (next.university !== prev.university) {
        setPlacesPayload(null);
        setCrowdByPlaceId({});
        setRawRecommendations([]);
        setChatPlan(null);
        setMapPlan(null);
      }
      setProfile(next);
      setSkippedIds([]);
      if (next.typical_budget_eur !== prev.typical_budget_eur) {
        setBudget(budgetIndexForEur(next.typical_budget_eur));
      }
      if (next.brings_food_often !== prev.brings_food_often) {
        setHasFood(Boolean(next.brings_food_often));
      }
    },
    [profile],
  );

  const handleUniversityChange = uniId => {
    handleProfileChange({ ...profile, university: uniId });
  };

  const activeCourses = useMemo(
    () => schedulesByUni[profile.university] ?? DEFAULT_SCHEDULES_BY_UNI.aueb,
    [schedulesByUni, profile.university],
  );

  const handleCoursesChange = useCallback(
    nextCourses => {
      setSchedulesByUni(prev => ({
        ...prev,
        [profile.university]: nextCourses,
      }));
    },
    [profile.university],
  );

  const handleResetSchedule = useCallback(() => {
    const fresh = (DEFAULT_SCHEDULES_BY_UNI[profile.university] ?? DEFAULT_SCHEDULES_BY_UNI.aueb).map(c => ({
      ...c,
    }));
    setSchedulesByUni(prev => ({
      ...prev,
      [profile.university]: fresh,
    }));
    setToast({ text: 'Το ωρολόγιο πρόγραμμα επανήλθε στις προεπιλογές της σχολής.' });
  }, [profile.university]);

  const handleSelectScheduleGap = gapItem => {
    const clampedHour = Math.min(21, Math.max(8, Math.floor(gapItem.startMin / 60)));
    const minute = gapItem.startMin >= 8 * 60 && gapItem.startMin < 22 * 60 ? gapItem.startMin % 60 : 0;
    setTimeSim(prev => ({
      ...prev,
      mode: 'custom',
      day_of_week: gapItem.day,
      hour_of_day: clampedHour,
      minute,
      is_exam_period: baseTiming.is_exam_period,
    }));
    setGapMinutes(gapItem.recommendedGapMin);
    setEpoch(Date.now());
    setNow(Date.now());
    setSkippedIds([]);
    setToast({
      text: `Επιλέχθηκε το κενό ${timeLabel(gapItem.startMin)}–${timeLabel(gapItem.endMin)} (${gapItem.recommendedGapMin}′).`,
    });
  };

  const handleTimePreset = presetId => {
    const found = TIME_PRESETS.find(p => p.id === presetId);
    if (!found) return;
    if (presetId === 'live') {
      setTimeSim(prev => ({ ...prev, mode: 'live', is_exam_period: 0 }));
    } else {
      setTimeSim({
        mode: presetId,
        day_of_week: found.day_of_week,
        hour_of_day: found.hour_of_day,
        minute: found.minute ?? 30,
        is_exam_period: found.is_exam_period,
      });
    }
    setEpoch(Date.now());
    setNow(Date.now());
    setSkippedIds([]);
  };

  const handleTimeCustom = (patch, keepLiveMode = false) => {
    setTimeSim(prev => ({
      ...prev,
      mode: keepLiveMode ? 'live' : 'custom',
      day_of_week: patch.day_of_week ?? baseTiming.day_of_week,
      hour_of_day: patch.hour_of_day ?? baseTiming.hour_of_day,
      minute: patch.minute ?? (keepLiveMode ? baseTiming.displayMinute : 0),
      is_exam_period: patch.is_exam_period ?? baseTiming.is_exam_period,
    }));
    setEpoch(Date.now());
    setNow(Date.now());
    setSkippedIds([]);
  };

  const onGap = (value, reset = false) => {
    setGapMinutes(value);
    setSkippedIds([]);
    if (reset) {
      setEpoch(Date.now());
      setNow(Date.now());
      setAcceptedPlan(null);
      setMapPlan(null);
    }
  };

  const openChatPlan = plan => {
    setChatPlan(plan);
    navigate('chatPlan');
  };

  const onMap = plan => {
    setMapPlan(plan ?? acceptedPlan);
    navigate('map');
  };

  const onAccept = plan => {
    if (plan.buffer < 0) {
      setToast({ text: 'Το πλάνο δεν χωράει πια στο διαθέσιμο κενό. Διάλεξε ανανεωμένη πρόταση.' });
      return;
    }
    const selected = {
      ...plan, acceptedAt: Date.now(), campusName: activeCampus.shortName,
      catalogue: { campus, places: uiPlaces },
    };
    setAcceptedPlan(selected);
    setAcceptedConditions(key);
    setMapPlan(selected);
    if (tab === 'chatPlan') navigate('recommendations');
    reminderSent.current = null;
    setToast({
      text: `${acceptedPlan ? 'Το ενεργό πλάνο αντικαταστάθηκε: ' : 'Επιλέχθηκε: '}${plan.title}`,
      map: true,
    });
    requestAnimationFrame(() => {
      if (tab === 'recommendations') {
        document.getElementById(`plan-${plan.id}`)?.scrollIntoView({ block: 'start' });
        document.getElementById(`plan-${plan.id}`)?.focus({ preventScroll: true });
      }
    });
  };

  const onFinish = reason => {
    setAcceptedPlan(null);
    setMapPlan(null);
    setToast({ text: reason === 'complete' ? 'Το πλάνο ολοκληρώθηκε!' : 'Το πλάνο ακυρώθηκε.' });
  };

  const onShare = async plan => {
    const startStr = timeLabel(plan.startMinute ?? currentStartMinute);
    const endStr = timeLabel((plan.startMinute ?? currentStartMinute) + plan.gapMinutes);
    const stopsStr = getPlanStopNames(plan).join(' → ');
    const costStr = plan.price === 0 ? 'Δωρεάν' : `~${plan.price}€`;
    const text = `Έχω κενό ${startStr}–${endStr} στο ${plan.campusName ?? activeCampus.shortName} — πάμε για «${plan.title}» (${stopsStr}, ${costStr}, επιστροφή ${timeLabel(plan.returnMinute)}); Πρόταση UniGap.`;
    shareOrigin.current = document.activeElement;
    const result = await sharePlanMessage(navigator, plan.title, text);
    if (result === 'shared') setToast({ text: 'Το πλάνο κοινοποιήθηκε.' });
    else if (result === 'copied') setToast({ text: 'Το μήνυμα αντιγράφηκε. Μπορείς να το στείλεις στην παρέα σου.' });
    else if (result === 'manual') {
      setShareText(text);
      shareDialog.current.showModal();
    }
  };

  const controls = {
    mood,
    onMood: change(setMood),
    budget,
    onBudget: change(setBudget),
    gapMinutes,
    onGap,
    hasFood,
    onFood: change(setHasFood),
  };

  const actions = {
    onAccept,
    onMap,
    onFinish,
    onShare,
    onSkip: id => {
      setSkippedIds(ids => [...ids, id]);
      setToast({ text: 'Το πλάνο παραλείφθηκε. Μπορείς να το επαναφέρεις.' });
    },
  };

  const mapCampus = UNIVERSITIES.find(u => u.id === mapPlan?.university) ?? activeCampus;
  const otherCampus = mapCampus.id !== activeCampus.id;

  const titles = {
    chatPlan: ['Πλάνο από τον Βοηθό', activeCampus.name],
    recommendations: ['Τα πλάνα σου', `${activeCampus.shortName} · Προτάσεις προσαρμοσμένες στο κενό σου`],
    map: ['Χάρτης περιοχής', `${mapCampus.name} · Κοντινά σημεία & διαδρομή`],
    profile: ['Το προφίλ μου', 'Οι προτιμήσεις & το προφίλ διαλείμματός σου'],
  };

  return (
    <div className="app-stage">
      <div className="phone-frame">
        <AppHeader
          title={titles[tab]?.[0]}
          subtitle={titles[tab]?.[1]}
          dark={dark}
          onToggle={() => setDark(d => !d)}
          backendOnline={backendOnline}
          assistant={
            tab !== 'profile' ? (
              <ChatbotDemo
                key={profile.university}
                payload={payload}
                placesById={placesById}
                campusName={activeCampus.shortName}
                remaining={remaining}
                startMinute={currentStartMinute}
                onPlan={openChatPlan}
                onMap={onMap}
              />
            ) : null
          }
        />

        {!backendOnline && (
          <div className="backend-banner" role="alert">
            <span>
              <strong>Δεν φορτώθηκαν όλα τα δεδομένα.</strong>{' '}
              Έλεγξε τη σύνδεση και δοκίμασε ξανά.
            </span>
            <button type="button" onClick={() => setRetryTick(t => t + 1)}>
              Δοκίμασε ξανά
            </button>
          </div>
        )}

        {toast && (
          <div className="notice" role={toast.reminder ? 'alert' : 'status'}>
            <span>{toast.text}</span>
            {toast.map && acceptedPlan && (
              <button onClick={() => onMap(acceptedPlan)}>Δες στον Χάρτη</button>
            )}
            <button aria-label="Κλείσιμο ενημέρωσης" onClick={() => setToast(null)}>
              ×
            </button>
          </div>
        )}

        {acceptedPlan && key !== acceptedConditions && (
          <div className="changed-banner">
            <span>Οι συνθήκες ή οι προτιμήσεις άλλαξαν.</span>
            <button onClick={() => navigate('recommendations')}>Δες ανανεωμένα πλάνα →</button>
          </div>
        )}

        <main ref={scrollRef} id="main-content" tabIndex={-1}>
          {tab === 'dashboard' ? (
            <Dashboard
              controls={controls}
              university={profile.university}
              onUniversity={handleUniversityChange}
              timeSim={timeSim}
              timing={baseTiming}
              onTimePreset={handleTimePreset}
              onTimeCustom={handleTimeCustom}
              acceptedPlan={acceptedPlan}
              activeElapsed={activeElapsed}
              elapsed={elapsed}
              reminder={profile.notifications}
              onReminder={value => setProfile(p => ({ ...p, notifications: value }))}
              energyPercent={energyPercent}
              onEnergyChange={handleEnergyChange}
              courses={activeCourses}
              onCoursesChange={handleCoursesChange}
              onResetSchedule={handleResetSchedule}
              onSelectGap={handleSelectScheduleGap}
              onToast={msg => setToast({ text: msg })}
              onGenerate={() => navigate('recommendations')}
              recommendationsCount={recommendations.length}
              loadingPlans={loadingPlans}
              {...actions}
            />
          ) : tab === 'recommendations' ? (
            <Recommendations
              controls={controls}
              university={profile.university}
              timing={baseTiming}
              recommendations={recommendations}
              acceptedPlan={acceptedPlan}
              skippedIds={skippedIds}
              onReset={() => setSkippedIds([])}
              avoidCrowds={avoidCrowds}
              onAvoid={change(setAvoidCrowds)}
              categoryOnly={categoryOnly}
              onCategoryOnly={change(setCategoryOnly)}
              loading={loadingPlans}
              backendOnline={backendOnline}
              onRetryBackend={() => setRetryTick(t => t + 1)}
              {...actions}
            />
          ) : tab === 'chatPlan' && chatPlan ? (
            <section className="chat-plan space-y-3">
              <div className="flex flex-wrap gap-2">
                <button className="chip" onClick={() => navigate('recommendations')}>Όλα τα πλάνα</button>
                <button className="primary" onClick={() => onMap(chatPlan)}>Δείξε στον Χάρτη</button>
              </div>
              <p className="muted">
                {activeCampus.shortName} · {timeLabel(chatPlan.startMinute)} · {chatPlan.gapMinutes}′ ·
                έως {chatPlan.chatContext.session_budget_eur} €. Η αποδοχή ξεκινά αυτό το πλάνο και κρατά τα φίλτρα σου.
              </p>
              <PlanCard plan={chatPlan} rank={0} active={false} {...actions}
                onSkip={id => { actions.onSkip(id); navigate('recommendations'); }} />
            </section>
          ) : tab === 'map' ? (
            <React.Suspense fallback={<p role="status">Φόρτωση χάρτη…</p>}>
              <MapView
                key={mapPlan?.id ?? profile.university}
                university={mapCampus.id}
                places={otherCampus ? mapPlan.catalogue.places : uiPlaces}
                campus={otherCampus ? mapPlan.catalogue.campus : campus}
                maxWalking={profile.max_walk_min}
                plan={mapPlan}
                acceptedPlan={acceptedPlan}
                recommendations={otherCampus ? [] : recommendations}
                onAccept={onAccept}
                onOpenPlan={openChatPlan}
                onShowActive={() => onMap(acceptedPlan)}
                onClear={() => setMapPlan(null)}
              />
            </React.Suspense>
          ) : (
            <Profile
              dark={dark}
              onTheme={() => setDark(d => !d)}
              profile={profile}
              persona={persona}
              personaLoading={personaLoading}
              backendOnline={backendOnline}
              onRetryBackend={() => setRetryTick(t => t + 1)}
              onProfileChange={handleProfileChange}
              onReset={() => {
                handleProfileChange({ ...DEFAULT_STUDENT_PROFILE });
                setToast({ text: 'Το προφίλ και οι προτιμήσεις επανήλθαν στις προεπιλογές.' });
              }}
            />
          )}
        </main>

        <BottomNav
          active={tab === 'chatPlan' ? 'recommendations' : tab}
          onChange={next => {
            if (next === 'map') setMapPlan(acceptedPlan?.university === profile.university ? acceptedPlan : null);
            navigate(next);
          }}
        />

        <dialog
          className="chat-demo-dialog surface"
          ref={shareDialog}
          aria-labelledby="share-title"
          onClose={() => shareOrigin.current?.focus()}
        >
          <h2 id="share-title">Αντιγραφή μηνύματος</h2>
          <p>Η αυτόματη αντιγραφή δεν είναι διαθέσιμη. Επίλεξε και αντέγραψε το μήνυμα:</p>
          <textarea
            aria-label="Μήνυμα κοινοποίησης"
            readOnly
            value={shareText}
            onFocus={e => e.target.select()}
          />
          <button className="primary" onClick={() => shareDialog.current.close()}>
            Κλείσιμο
          </button>
        </dialog>
      </div>
    </div>
  );
}
