/**
 * UniGap V3 — API Client & ML Data Adapters (FastAPI <-> React).
 * Συνδέει το frontend με τα endpoints του backend (/api/*) χωρίς διαρροή
 * επιπλέον UI πεδίων στα αυστηρά Pydantic schemas (extra="forbid").
 */

export const UNIVERSITIES = [
  {
    id: 'aueb',
    shortName: 'ΟΠΑ',
    name: 'Οικονομικό Πανεπιστήμιο Αθηνών',
    area: 'Πατησίων 76, Αθήνα',
  },
  {
    id: 'unipi',
    shortName: 'ΠΑΠΕΙ',
    name: 'Πανεπιστήμιο Πειραιώς',
    area: 'Καραολή & Δημητρίου 80, Πειραιάς',
  },
  {
    id: 'ekpa_law',
    shortName: 'Νομική ΕΚΠΑ',
    name: 'Νομική Σχολή ΕΚΠΑ',
    area: 'Σόλωνος 57, Κέντρο',
  },
  {
    id: 'panteion',
    shortName: 'Πάντειο',
    name: 'Πάντειο Πανεπιστήμιο',
    area: 'Λεωφ. Συγγρού 136, Καλλιθέα',
  },
];

export const DAY_NAMES_EL = [
  'Δευτέρα',
  'Τρίτη',
  'Τετάρτη',
  'Πέμπτη',
  'Παρασκευή',
  'Σάββατο',
  'Κυριακή',
];

export const TIME_PRESETS = [
  {
    id: 'live',
    icon: '🕒',
    label: 'Τώρα',
    description: 'Τρέχουσα ημέρα & ώρα',
  },
  {
    id: 'peak',
    icon: '☀️',
    label: 'Μεσημέρι (12:30)',
    description: 'Τετάρτη 12:30 · μεσημεριανή ώρα αιχμής',
    day_of_week: 2,
    hour_of_day: 12,
    minute: 30,
    is_exam_period: 0,
  },
  {
    id: 'afternoon',
    icon: '🌇',
    label: 'Απόγευμα (16:30)',
    description: 'Τετάρτη 16:30 · πιο ήρεμη ώρα',
    day_of_week: 2,
    hour_of_day: 16,
    minute: 30,
    is_exam_period: 0,
  },
  {
    id: 'exam',
    icon: '📚',
    label: 'Εξεταστική',
    description: 'Τετάρτη 12:30 · αυξημένη κίνηση σε βιβλιοθήκες',
    day_of_week: 2,
    hour_of_day: 12,
    minute: 30,
    is_exam_period: 1,
  },
];

export const DEFAULT_STUDENT_PROFILE = {
  university: 'aueb',
  study_year: 3,
  typical_budget_eur: 8,
  max_walk_min: 12,
  prefers_quiet: 4,
  crowd_tolerance: 3,
  social_pref: 'any',
  brings_food_often: 0,
  needs_wifi_power: 1,
  pref_study: 4,
  pref_coffee: 4,
  pref_food: 3,
  pref_relax: 3,
  quiet_only: false,
  notifications: true,
};

export const PROFILE_API_KEYS = [
  'university',
  'study_year',
  'typical_budget_eur',
  'max_walk_min',
  'prefers_quiet',
  'crowd_tolerance',
  'social_pref',
  'brings_food_often',
  'needs_wifi_power',
  'pref_study',
  'pref_coffee',
  'pref_food',
  'pref_relax',
];

const PLACE_TYPE_META = {
  library: { category: 'study', label: 'Βιβλιοθήκη', emoji: '📚', accent: 'blue' },
  study_cafe: { category: 'study', label: 'Study Cafe (Wi-Fi)', emoji: '💻', accent: 'mint' },
  cafe: { category: 'coffee', label: 'Καφέ', emoji: '☕', accent: 'peach' },
  food: { category: 'food', label: 'Φαγητό / Φούρνος', emoji: '🥪', accent: 'yellow' },
  park: { category: 'relax', label: 'Πάρκο / Πλατεία', emoji: '🌿', accent: 'lavender' },
};

const PLAN_CATEGORY_META = {
  study: { icon: '📚', accent: 'blue', label: 'Διάβασμα' },
  coffee: { icon: '☕', accent: 'peach', label: 'Καφές' },
  food: { icon: '🥪', accent: 'yellow', label: 'Φαγητό' },
  relax: { icon: '🌿', accent: 'lavender', label: 'Χαλάρωση' },
};

export const ENERGY_TO_INT = { low: 1, medium: 2, high: 3 };

/** Κανονικοποιεί τιμή ενέργειας (ποσοστό 0..100 ή 'low'|'medium'|'high') σε ακέραιο ποσοστό 0..100. */
export function clampEnergyPercent(value) {
  if (value === 'low') return 20;
  if (value === 'medium') return 65;
  if (value === 'high') return 90;
  const num = Number(value);
  if (!Number.isFinite(num)) return 65;
  return Math.min(100, Math.max(0, Math.round(num)));
}

/** Αντιστοιχίζει ποσοστό ενέργειας (0..100) ή λεκτικό σε μία από τις 3 ζώνες ('low' | 'medium' | 'high'). */
export function energyPercentToBand(value) {
  if (value === 'low' || value === 'medium' || value === 'high') return value;
  const pct = clampEnergyPercent(value);
  if (pct <= 33) return 'low';
  if (pct <= 66) return 'medium';
  return 'high';
}

/** Επιστρέφει ομαλά μεταβαλλόμενο χρώμα HSL από πράσινο (100%) -> κίτρινο/πορτοκαλί (50%) -> κόκκινο (0%). */
export function energyBarColor(percent) {
  const pct = clampEnergyPercent(percent);
  if (pct <= 50) {
    const hue = Math.round((pct / 50) * 45);
    return `hsl(${hue}, 84%, 48%)`;
  }
  const hue = Math.round(45 + ((pct - 50) / 50) * 100);
  return `hsl(${hue}, 74%, 41%)`;
}

/** Πλήρη μεταδεδομένα εμφάνισης για την μπάρα ενέργειας του χρήστη. */
export function energyBandMeta(value) {
  const percent = clampEnergyPercent(value);
  const band = energyPercentToBand(percent);
  const color = energyBarColor(percent);
  const startColor = energyBarColor(Math.max(0, percent - 18));
  if (band === 'low') {
    return {
      percent,
      band,
      levelInt: 1,
      label: 'Χαμηλή',
      hint: 'Προτεραιότητα σε ξεκούραστες & κοντινές επιλογές',
      color,
      startColor,
    };
  }
  if (band === 'medium') {
    return {
      percent,
      band,
      levelInt: 2,
      label: 'Κανονική',
      hint: 'Ισορροπημένο διάλειμμα χωρίς βιασύνη',
      color,
      startColor,
    };
  }
  return {
    percent,
    band,
    levelInt: 3,
    label: 'Υψηλή',
    hint: 'Όρεξη για περπάτημα, διάβασμα ή βόλτα',
    color,
    startColor,
  };
}

/** Μετατρέπει αποθηκευμένο προφίλ (ακόμη και από V2 localStorage) σε έγκυρο προφίλ V3. */
export function normalizeProfile(raw = {}) {
  const merged = { ...DEFAULT_STUDENT_PROFILE };
  if (!raw || typeof raw !== 'object') return merged;

  // Συμβατότητα με παλιές κλείδες V2
  if (typeof raw.maxWalking === 'number' && raw.max_walk_min === undefined) {
    merged.max_walk_min = Math.min(20, Math.max(5, Math.round(raw.maxWalking)));
  }
  if (typeof raw.quietPlaces === 'boolean' && raw.prefers_quiet === undefined) {
    merged.prefers_quiet = raw.quietPlaces ? 4 : 2;
  }

  if (UNIVERSITIES.some(u => u.id === raw.university)) merged.university = raw.university;
  if ([1, 2, 3, 4, 5].includes(Number(raw.study_year))) merged.study_year = Number(raw.study_year);
  if ([0, 4, 8, 15].includes(Number(raw.typical_budget_eur))) {
    merged.typical_budget_eur = Number(raw.typical_budget_eur);
  }
  if (Number.isFinite(Number(raw.max_walk_min))) {
    merged.max_walk_min = Math.min(20, Math.max(5, Math.round(Number(raw.max_walk_min))));
  }
  for (const key of ['prefers_quiet', 'crowd_tolerance', 'pref_study', 'pref_coffee', 'pref_food', 'pref_relax']) {
    if (Number.isFinite(Number(raw[key]))) {
      merged[key] = Math.min(5, Math.max(1, Math.round(Number(raw[key]))));
    }
  }
  if (['solo', 'group', 'any'].includes(raw.social_pref)) merged.social_pref = raw.social_pref;
  if (raw.brings_food_often !== undefined) merged.brings_food_often = raw.brings_food_often ? 1 : 0;
  if (raw.needs_wifi_power !== undefined) merged.needs_wifi_power = raw.needs_wifi_power ? 1 : 0;
  if (typeof raw.quiet_only === 'boolean') merged.quiet_only = raw.quiet_only;
  if (typeof raw.notifications === 'boolean') merged.notifications = raw.notifications;

  return merged;
}

/** Εξάγει αυστηρά τα 13 πεδία του Pydantic Profile (extra="forbid"). */
export function pickApiProfile(profile) {
  const clean = normalizeProfile(profile);
  const payload = {};
  for (const key of PROFILE_API_KEYS) payload[key] = clean[key];
  return payload;
}

/** Μετατρέπει JS Date σε ημέρα/ώρα Αθήνας συμβατή με το backend (Δευτέρα=0..Κυριακή=6, ώρα 8..21). */
export function resolveTimingState(timeSim, nowMs = Date.now()) {
  if (timeSim?.mode && timeSim.mode !== 'live') {
    const day = Math.min(6, Math.max(0, Number(timeSim.day_of_week ?? 2)));
    const hour = Math.min(21, Math.max(8, Number(timeSim.hour_of_day ?? 12)));
    const minute = Math.min(59, Math.max(0, Number(timeSim.minute ?? 30)));
    const exam = timeSim.is_exam_period ? 1 : 0;
    return {
      mode: timeSim.mode,
      day_of_week: day,
      hour_of_day: hour,
      displayHour: hour,
      displayMinute: minute,
      startMinute: hour * 60 + minute,
      is_exam_period: exam,
      clampedLiveHour: false,
    };
  }

  const date = new Date(nowMs);
  let jsDay = date.getDay();
  let hour = date.getHours();
  let minute = date.getMinutes();

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Athens',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const wkMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };
    if (wkMap[map.weekday] !== undefined) jsDay = wkMap[map.weekday];
    if (map.hour !== undefined) hour = Number(map.hour) % 24;
    if (map.minute !== undefined) minute = Number(map.minute);
  } catch {
    // Fallback σε τοπική ώρα συστήματος
  }

  const pythonDay = (jsDay + 6) % 7;
  const apiHour = Math.min(21, Math.max(8, hour));
  const clamped = apiHour !== hour;
  const effectiveMinute = clamped ? 0 : minute;

  return {
    mode: 'live',
    day_of_week: pythonDay,
    hour_of_day: apiHour,
    displayHour: hour,
    displayMinute: minute,
    startMinute: apiHour * 60 + effectiveMinute,
    is_exam_period: timeSim?.is_exam_period ? 1 : 0,
    clampedLiveHour: clamped,
  };
}

/** Κατασκευάζει έγκυρο RecommendationRequest payload για το POST /api/recommend. */
export function buildRecommendationPayload({
  profile,
  timing,
  gapMinutes,
  sessionBudgetEur,
  mood,
  energy,
  hasFood,
  avoidCrowds,
  categoryOnly = false,
  skippedIds = [],
  topN = 20,
}) {
  return {
    ...pickApiProfile(profile),
    day_of_week: timing.day_of_week,
    hour_of_day: timing.hour_of_day,
    is_exam_period: timing.is_exam_period ? 1 : 0,
    gap_duration_min: Math.min(180, Math.max(30, Math.round(gapMinutes))),
    session_budget_eur: Math.min(15, Math.max(0, Number(sessionBudgetEur))),
    mood,
    energy_level: ENERGY_TO_INT[energyPercentToBand(energy)] ?? 2,
    has_food_from_home: hasFood ? 1 : 0,
    avoid_crowds: Boolean(avoidCrowds),
    quiet_only: Boolean(profile.quiet_only),
    category_only: Boolean(categoryOnly),
    skipped_plan_ids: skippedIds.slice(0, 100),
    top_n: Math.min(20, Math.max(1, topN)),
  };
}

/** Προβάλλει τις πραγματικές συντεταγμένες (lat, lon) μιας σχολής σε ποσοστά x/y (10..90%) για συμβατότητα χάρτη. */
export function adaptPlacesForUi(placesResponse, crowdByPlaceId = {}) {
  const rawPlaces = placesResponse?.places ?? [];
  const campuses = placesResponse?.universities ?? {};
  const campus = Object.values(campuses)[0] ?? null;

  const allLats = [...rawPlaces.map(p => p.lat), ...(campus ? [campus.lat] : [])];
  const allLons = [...rawPlaces.map(p => p.lon), ...(campus ? [campus.lon] : [])];
  const minLat = Math.min(...allLats, 37.94);
  const maxLat = Math.max(...allLats, 38.0);
  const minLon = Math.min(...allLons, 23.64);
  const maxLon = Math.max(...allLons, 23.74);
  const latSpan = Math.max(0.004, maxLat - minLat);
  const lonSpan = Math.max(0.004, maxLon - minLon);

  const project = (lat, lon) => ({
    x: Math.round(12 + ((lon - minLon) / lonSpan) * 76),
    y: Math.round(12 + ((maxLat - lat) / latSpan) * 76),
  });

  const campusPos = campus ? project(campus.lat, campus.lon) : { x: 48, y: 48 };

  const places = rawPlaces.map(p => {
    const meta = PLACE_TYPE_META[p.place_type] ?? PLACE_TYPE_META.cafe;
    const pos = project(p.lat, p.lon);
    const crowdInfo = crowdByPlaceId[p.place_id];
    const estCost =
      p.place_type === 'library' || p.place_type === 'park'
        ? 'Δωρεάν'
        : p.place_type === 'study_cafe'
          ? '~4€'
          : p.place_type === 'cafe' || p.osm_type === 'bakery'
            ? '~3€'
            : p.cuisine === 'pizza' || p.cuisine === 'sushi'
              ? '~12€'
              : '~6€';

    return {
      ...p,
      id: p.place_id,
      category: meta.category,
      categoryLabel: meta.label,
      emoji: meta.emoji,
      walking: p.walk_from_campus_min,
      quiet: p.place_type === 'library',
      hasWifi: p.internet_access === 'wlan',
      crowd: crowdInfo?.crowd_level ?? 'low',
      waitMinutes: crowdInfo?.wait_minutes ?? 0,
      address: p.address || 'Κοντά στη σχολή',
      hours: p.opening_hours || 'Δεν αναφέρεται ωράριο',
      priceRange: estCost,
      description: `${meta.label}${p.internet_access === 'wlan' ? ' · Wi-Fi' : ''} · ${p.straight_distance_m}μ. από τη σχολή.`,
      x: pos.x,
      y: pos.y,
    };
  });

  return { places, campus, campusPos };
}

/** Μετασχηματίζει ένα Recommendation του FastAPI σε αντικείμενο έτοιμο για PlanCard, Dashboard & MapView. */
export function adaptRecommendationForUi(rec, { placesById = {}, campusName = 'τη σχολή', startMinute = 720, gapMinutes = 90 } = {}) {
  const catMeta = PLAN_CATEGORY_META[rec.plan_category] ?? PLAN_CATEGORY_META.study;
  const stayTotal = rec.stops.reduce((sum, s) => sum + s.stay_min, 0);
  const buffer = gapMinutes - rec.plan_duration_min;

  let cursor = startMinute;
  const timeline = [{ time: cursor, label: `Εκκίνηση από ${campusName}` }];
  const seenWait = new Set();

  rec.stops.forEach((stop, index) => {
    cursor += rec.walk_legs_min[index] ?? 0;
    const waitHere = seenWait.has(stop.place_id) ? 0 : stop.wait_minutes;
    seenWait.add(stop.place_id);
    timeline.push({
      time: cursor,
      label: `${stop.name} · ${stop.stay_min}′ παραμονή${waitHere > 0 ? ` + ~${waitHere}′ αναμονή` : ''}`,
    });
    cursor += waitHere + stop.stay_min;
  });

  const departure = cursor;
  cursor += rec.walk_legs_min.at(-1) ?? 0;
  timeline.push({ time: cursor, label: `Επιστροφή · ${campusName}` });

  const stopPlaces = rec.stops.map(s => placesById[s.place_id] ?? {
    id: s.place_id,
    place_id: s.place_id,
    name: s.name,
    crowd: s.crowd_level,
    waitMinutes: s.wait_minutes,
    x: 50,
    y: 50,
  });

  const taglineParts = [catMeta.label];
  if (rec.plan_is_quiet) taglineParts.push('Ήσυχο περιβάλλον');
  if (rec.plan_has_wifi) taglineParts.push('Wi-Fi');
  if (rec.requires_food_from_home) taglineParts.push('Φαγητό από το σπίτι');
  if (rec.stops.length > 1) taglineParts.push(`${rec.stops.length} στάσεις`);

  const score = Math.min(100, Math.max(0, Math.round(rec.match_score)));
  const fitLead =
    score >= 85
      ? 'Ταιριάζει εξαιρετικά στις προτιμήσεις σου — φοιτητές με παρόμοιο πρόγραμμα και συνήθειες το επιλέγουν πολύ συχνά'
      : score >= 60
        ? 'Καλή επιλογή για το κενό σου με βάση τις προτιμήσεις και τον διαθέσιμο χρόνο σου'
        : 'Εναλλακτική πρόταση που χωράει στα όρια χρόνου και εξόδων που όρισες';
  const waitClause =
    rec.wait_minutes === 0
      ? 'χωρίς αναμονή'
      : `με περίπου ${rec.wait_minutes}′ αναμονή`;
  const bufferClause =
    buffer >= 10
      ? `και άνετο περιθώριο ${buffer}′ πριν το επόμενο μάθημα.`
      : buffer >= 0
        ? `και περιθώριο ${buffer}′ για την επιστροφή σου.`
        : 'αλλά ο χρόνος επιστροφής είναι πλέον οριακός.';
  const userExplanation = `${fitLead}, ${waitClause} ${bufferClause}`;

  return {
    ...rec,
    id: rec.plan_id,
    mood: rec.plan_category,
    icon: rec.requires_food_from_home ? '🍱' : catMeta.icon,
    accent: catMeta.accent,
    tagline: taglineParts.join(' · '),
    price: rec.plan_cost_eur,
    walking: rec.plan_walk_min,
    travelMinutes: rec.total_walk_min,
    waiting: rec.wait_minutes,
    stay: stayTotal,
    duration: rec.plan_duration_min,
    gapMinutes,
    startMinute,
    returnMinute: cursor,
    departure,
    buffer,
    legs: rec.walk_legs_min,
    quiet: Boolean(rec.plan_is_quiet),
    hasWifi: Boolean(rec.plan_has_wifi),
    maxCrowd: rec.crowd_level,
    highCrowd: rec.crowd_level === 'high',
    score,
    matchScoreExact: rec.match_score,
    userExplanation,
    timeline,
    stopPlaces,
    activities: rec.stops.map(s => ({
      label: s.name,
      minutes: s.stay_min,
      placeId: s.place_id,
      crowd_level: s.crowd_level,
      wait_minutes: s.wait_minutes,
      cost_eur: s.cost_eur,
    })),
  };
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      if (body?.detail) detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      // ignore non-json error body
    }
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }
  return response.json();
}

export function fetchHealth(signal) {
  return requestJson('/api/health', { method: 'GET', signal });
}

export function fetchPlaces(university, signal) {
  const qs = university ? `?university=${encodeURIComponent(university)}` : '';
  return requestJson(`/api/places${qs}`, { method: 'GET', signal });
}

export function fetchCrowdPrediction(payload, signal) {
  return requestJson('/api/predict-crowd', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

export function fetchRecommendations(payload, signal) {
  return requestJson('/api/recommend', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}

export function fetchPersona(profile, signal) {
  return requestJson('/api/persona', {
    method: 'POST',
    body: JSON.stringify(pickApiProfile(profile)),
    signal,
  });
}

export function postChatMessage(payload, signal) {
  return requestJson('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
}
