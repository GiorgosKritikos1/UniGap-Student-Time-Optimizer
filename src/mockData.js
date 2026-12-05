/**
 * UniGap ACADEMIC MOCK DATA.
 * All coordinates, places, schedules and scores are illustrative.
 * They are NOT retrieved from a live service or trained ML model.
 */

export const student = {
  firstName: 'Αλέξη',
  initials: 'Α',
  department: 'Τμήμα Πληροφορικής',
  σχολή: 'Σχολή · Αθήνα (προσομοίωση)',
};

export const todaySchedule = [
  { id: 'c1', start: '09:00', end: '10:30', title: 'Αλγόριθμοι', detail: 'Αίθουσα Α2', type: 'class' },
  { id: 'c2', start: '10:45', end: '12:00', title: 'Βάσεις Δεδομένων', detail: 'Αμφιθέατρο 3', type: 'class' },
  { id: 'gap', start: '12:00', end: '13:30', title: 'Ελεύθερος χρόνος', detail: '90 λεπτά για σένα', type: 'gap' },
  { id: 'c3', start: '13:30', end: '15:00', title: 'Τεχνητή Νοημοσύνη', detail: 'Αίθουσα Β1', type: 'class' },
];

export const nextGap = {
  start: '12:00',
  end: '13:30',
  minutes: 90,
  label: 'Μεταξύ 2 μαθημάτων',
};

export const moods = [
  { id: 'study', label: 'Διάβασμα', emoji: '📚', color: 'mint' },
  { id: 'coffee', label: 'Καφές', emoji: '☕', color: 'peach' },
  { id: 'relax', label: 'Χαλάρωση', emoji: '🧘', color: 'lavender' },
  { id: 'food', label: 'Φαγητό', emoji: '🥪', color: 'yellow' },
];

export const places = [
  {
    id: 'library', name: 'Study Nest', category: 'study', categoryLabel: 'Αναγνωστήριο',
    subtitle: 'Ήσυχο περιβάλλον · Wi-Fi', walking: 5, price: 0, rating: 4.8,
    quiet: true, x: 24, y: 26, emoji: '📚', address: 'Κοντά στη σχολή · προσομοίωση',
  },
  {
    id: 'coffee', name: 'Corner Cup', category: 'coffee', categoryLabel: 'Καφέ',
    subtitle: 'Καφές & μικρά σνακ', walking: 7, price: 3, rating: 4.7,
    quiet: false, x: 66, y: 35, emoji: '☕', address: 'Βόρεια πλατεία · προσομοίωση',
  },
  {
    id: 'park', name: 'Green Yard', category: 'relax', categoryLabel: 'Πάρκο',
    subtitle: 'Πράσινο & καθαρός αέρας', walking: 8, price: 0, rating: 4.9,
    quiet: true, x: 80, y: 68, emoji: '🌳', address: 'Πεζόδρομος · προσομοίωση',
  },
  {
    id: 'food', name: 'Campus Bites', category: 'food', categoryLabel: 'Γρήγορο φαγητό',
    subtitle: 'Ελαφρύ μεσημεριανό', walking: 4, price: 7, rating: 4.6,
    quiet: false, x: 36, y: 69, emoji: '🥪', address: 'Δίπλα στη σχολή · προσομοίωση',
  },
  {
    id: 'quiet', name: 'Quiet Corner', category: 'study', categoryLabel: 'Ήσυχο καφέ',
    subtitle: 'Πρίζες · χώροι για διάβασμα', walking: 9, price: 4, rating: 4.9,
    quiet: true, x: 77, y: 15, emoji: '🍵', address: 'Δυτικό στενό · προσομοίωση',
  },
  {
    id: 'snack', name: 'Little Break', category: 'food', categoryLabel: 'Σνακ',
    subtitle: 'Σάντουιτς & χυμοί', walking: 6, price: 5, rating: 4.5,
    quiet: false, x: 18, y: 54, emoji: '🥙', address: 'Κοντινή αγορά · προσομοίωση',
  },
];

export const plans = [
  {
    id: 'p1', title: 'Διάβασμα και καφές', tagline: 'Λίγο διάβασμα, λίγο διάλειμμα.',
    mood: 'study', duration: 80, price: 3, tier: 1, walking: 7, quiet: true,
    match: 95, accent: 'mint', icon: '📚',
    activities: [
      { label: 'Διάβασμα στο Study Nest', minutes: 45, placeId: 'library', icon: '📚' },
      { label: 'Καφές στο Corner Cup', minutes: 25, placeId: 'coffee', icon: '☕' },
    ],
    travelMinutes: 10,
    why: 'Χωράει στο κενό σου και συνδυάζει συγκέντρωση με ένα μικρό διάλειμμα.',
  },
  {
    id: 'p2', title: 'Ώρα συγκέντρωσης', tagline: 'Ώρα να προχωρήσεις την ύλη.',
    mood: 'study', duration: 70, price: 0, tier: 1, walking: 5, quiet: true,
    match: 92, accent: 'blue', icon: '🎧',
    activities: [{ label: 'Συγκεντρωμένο διάβασμα στο Study Nest', minutes: 60, placeId: 'library', icon: '✍️' }],
    travelMinutes: 10,
    why: 'Χωρίς κόστος, χωρίς περισπασμούς και με χρόνο για να επιστρέψεις στο μάθημα.',
  },
  {
    id: 'p3', title: 'Ήρεμο διάλειμμα', tagline: 'Ανάσα πριν το επόμενο μάθημα.',
    mood: 'relax', duration: 65, price: 0, tier: 1, walking: 8, quiet: true,
    match: 91, accent: 'lavender', icon: '🌿',
    activities: [
      { label: 'Μικρή βόλτα στο Green Yard', minutes: 30, placeId: 'park', icon: '🌳' },
      { label: 'Χαλάρωση σε παγκάκι', minutes: 20, placeId: 'park', icon: '🧘' },
    ],
    travelMinutes: 15,
    why: 'Ένα ήρεμο διάλειμμα χωρίς έξοδα και μακριά από την οθόνη.',
  },
  {
    id: 'p4', title: 'Καφές με παρέα', tagline: 'Χρόνος για φίλους και κουβέντα.',
    mood: 'coffee', duration: 65, price: 5, tier: 2, walking: 7, quiet: false,
    match: 93, accent: 'peach', icon: '☕',
    activities: [{ label: 'Καφές με παρέα στο Corner Cup', minutes: 50, placeId: 'coffee', icon: '☕' }],
    travelMinutes: 15,
    why: 'Κοντινή επιλογή για κοινωνικό διάλειμμα, χωρίς άγχος χρόνου.',
  },
  {
    id: 'p5', title: 'Γεύμα και ανανέωση', tagline: 'Φαγητό και νέα ενέργεια.',
    mood: 'food', duration: 70, price: 7, tier: 2, walking: 4, quiet: false,
    match: 94, accent: 'yellow', icon: '🥪',
    activities: [
      { label: 'Γεύμα στο Campus Bites', minutes: 40, placeId: 'food', icon: '🥗' },
      { label: 'Χαλαρή βόλτα', minutes: 20, placeId: 'park', icon: '🚶' },
    ],
    travelMinutes: 10,
    why: 'Προλαβαίνεις φαγητό και μικρή βόλτα πριν επιστρέψεις.',
  },
  {
    id: 'p6', title: 'Καφές με ησυχία', tagline: 'Ένας καφές με ησυχία.',
    mood: 'coffee', duration: 80, price: 4, tier: 2, walking: 9, quiet: true,
    match: 89, accent: 'mint', icon: '🍵',
    activities: [
      { label: 'Ρόφημα στο Quiet Corner', minutes: 30, placeId: 'quiet', icon: '🍵' },
      { label: 'Σημειώσεις ή προσωπικές σημειώσεις', minutes: 30, placeId: 'quiet', icon: '📝' },
    ],
    travelMinutes: 20,
    why: 'Εναλλακτική με ήσυχο περιβάλλον για να γεμίσεις μπαταρίες.',
  },
  {
    id: 'p7', title: 'Κολατσιό και βόλτα', tagline: 'Κάτι μικρό και μετά κίνηση.',
    mood: 'food', duration: 65, price: 5, tier: 2, walking: 6, quiet: false,
    match: 88, accent: 'peach', icon: '🥙',
    activities: [
      { label: 'Κολατσιό στο Little Break', minutes: 25, placeId: 'snack', icon: '🥙' },
      { label: 'Περίπατος στη γειτονιά', minutes: 25, placeId: 'park', icon: '🚶' },
    ],
    travelMinutes: 15,
    why: 'Οικονομικό σνακ και ένα ευχάριστο διάλειμμα κίνησης.',
  },
  {
    id: 'p8', title: 'Βόλτα και διάβασμα', tagline: 'Χαλαρό ξεκίνημα, καθαρό μυαλό.',
    mood: 'relax', duration: 80, price: 4, tier: 2, walking: 9, quiet: true,
    match: 90, accent: 'blue', icon: '🌤️',
    activities: [
      { label: 'Σύντομη βόλτα στο Green Yard', minutes: 25, placeId: 'park', icon: '🌿' },
      { label: 'Ήσυχο ρόφημα στο Quiet Corner', minutes: 35, placeId: 'quiet', icon: '🍵' },
    ],
    travelMinutes: 20,
    why: 'Συνδυάζει κίνηση, πράσινο και χαλαρή επιστροφή στην ημέρα.',
  },
  {
    id: 'p9', title: 'Μικρό διάλειμμα καφέ', tagline: 'Μικρή απόδραση, νέα ενέργεια.',
    mood: 'coffee', duration: 60, price: 3, tier: 1, walking: 7, quiet: false,
    match: 87, accent: 'peach', icon: '🧋',
    activities: [{ label: 'Καφές στο Corner Cup', minutes: 45, placeId: 'coffee', icon: '☕' }],
    travelMinutes: 15,
    why: 'Οικονομικό διάλειμμα με χρόνο για επιστροφή στη σχολή.',
  },
  {
    id: 'p10', title: 'Φαγητό από το σπίτι', tagline: 'Το δικό σου γεύμα, χωρίς έξοδα.',
    mood: 'food', duration: 65, price: 0, tier: 1, walking: 8, quiet: true,
    match: 88, accent: 'yellow', icon: '🍱',
    activities: [
      { label: 'Κολατσιό από το σπίτι στο Green Yard', minutes: 40, placeId: 'park', icon: '🍱' },
      { label: 'Λίγος καθαρός αέρας', minutes: 10, placeId: 'park', icon: '🌿' },
    ],
    travelMinutes: 15,
    why: 'Έχεις μαζί σου το φαγητό σου; Γλιτώνεις χρήματα και απολαμβάνεις ένα διάλειμμα.',
  },
  {
    id: 'p11', title: 'Μια μικρή απόλαυση', tagline: 'Καφές και ένα ωραίο γεύμα.',
    mood: 'coffee', duration: 85, price: 10, tier: 3, walking: 7, quiet: false,
    match: 90, accent: 'peach', icon: '✨',
    activities: [
      { label: 'Καφές στο Corner Cup', minutes: 30, placeId: 'coffee', icon: '☕' },
      { label: 'Γεύμα στο Campus Bites', minutes: 40, placeId: 'food', icon: '🥪' },
    ],
    travelMinutes: 15,
    why: 'Για τις φορές που έχεις χρόνο και θέλεις ένα πιο ολοκληρωμένο διάλειμμα.',
  },
];

export const defaultPreferences = {
  quietPlaces: true,
  maxWalking: 10,
  notifications: true,
};


// All locations and occupancy levels are illustrative, never live measurements.
export const crowdLabels = { low: 'Χαμηλός', medium: 'Μέτριος', high: 'Υψηλός' };
const levels = { library: 'low', coffee: 'high', park: 'low', food: 'high', quiet: 'low', snack: 'medium' };
places.forEach(p => Object.assign(p, {
  crowd: levels[p.id], servesFood: ['coffee', 'food', 'quiet', 'snack'].includes(p.id),
  hours: p.id === 'park' ? '08:00–21:00' : '08:00–18:00',
  priceRange: p.price === 0 ? 'Δωρεάν' : `${p.price}–${p.price + 3}€`,
  description: `${p.subtitle}. Ενδεικτικός χώρος για φοιτητικό διάλειμμα.`,
}));
places.push(
  { id: 'bakery', name: 'Φοιτητικός φούρνος', category: 'food', categoryLabel: 'Φούρνος', subtitle: 'Πίτες και σάντουιτς', walking: 5, price: 3, rating: 4.6, quiet: false, x: 52, y: 83, emoji: '🥐', crowd: 'low', servesFood: true, hours: '07:00–17:00', address: 'Νότια στοά · ενδεικτικό σημείο', priceRange: '2–4€', description: 'Μικρό οικονομικό γεύμα κοντά στη σχολή.' },
  { id: 'garden', name: 'Κήπος της γειτονιάς', category: 'relax', categoryLabel: 'Κήπος', subtitle: 'Σκιά και παγκάκια', walking: 12, price: 0, rating: 4.8, quiet: true, x: 12, y: 82, emoji: '🌿', crowd: 'low', servesFood: false, hours: '08:00–20:00', address: 'Δυτικός πεζόδρομος · ενδεικτικό σημείο', priceRange: 'Δωρεάν', description: 'Ήρεμη επιλογή για περισσότερο περπάτημα.' },
  { id: 'reading', name: 'Δημοτικό αναγνωστήριο', category: 'study', categoryLabel: 'Αναγνωστήριο', subtitle: 'Πρίζες και ατομικά τραπέζια', walking: 16, price: 0, rating: 4.8, quiet: true, x: 15, y: 12, emoji: '📖', crowd: 'medium', servesFood: false, hours: '09:00–20:00', address: 'Πλατεία βιβλίου · ενδεικτικό σημείο', priceRange: 'Δωρεάν', description: 'Εναλλακτικός χώρος για συγκέντρωση.' },
  { id: 'terrace', name: 'Καφέ στην ταράτσα', category: 'coffee', categoryLabel: 'Καφέ', subtitle: 'Θέα και ήσυχα τραπέζια', walking: 20, price: 4, rating: 4.7, quiet: true, x: 89, y: 43, emoji: '☕', crowd: 'low', servesFood: true, hours: '09:00–22:00', address: 'Ανατολική πλατεία · ενδεικτικό σημείο', priceRange: '3–7€', description: 'Για μεγάλα κενά και διάθεση για περπάτημα.' }
);
[
  ['p12', 'Γρήγορο οικονομικό γεύμα', 'food', 'bakery', 25, 3, '🥐'],
  ['p13', 'Ανάσα στον κήπο', 'relax', 'garden', 35, 0, '🌿'],
  ['p14', 'Διάβασμα στη γειτονιά', 'study', 'reading', 40, 0, '📖'],
  ['p15', 'Καφές με θέα', 'coffee', 'terrace', 30, 4, '☕'],
].forEach(([id, title, mood, placeId, minutes, price, icon]) => {
  const place = places.find(p => p.id === placeId);
  plans.push({ id, title, mood, price, icon, tagline: place.subtitle, walking: place.walking,
    quiet: place.quiet, tier: price <= 4 ? 1 : 2, match: 90, accent: 'mint',
    activities: [{ label: title, minutes, placeId, icon }],
    travelMinutes: place.walking * 2, duration: minutes + place.walking * 2,
    why: place.description });
});

export const budgetOptions = [
  { id: 0, label: 'Δωρεάν (0€)', max: 0 },
  { id: 1, label: 'Οικονομικό (έως 4€)', max: 4 },
  { id: 2, label: 'Μέτριο (έως 8€)', max: 8 },
  { id: 3, label: 'Άνετο (έως 15€)', max: 15 },
];
export const timeLabel = minutes => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
export function getPlanPlaces(plan) {
  return [...new Set(plan.activities.map(a => a.placeId))].map(id => places.find(p => p.id === id));
}
// Explicit route legs keep the map, timeline and total travel in agreement.
export function routeLegs(plan) {
  const stops = getPlanPlaces(plan);
  return [stops[0].walking, ...stops.slice(1).map((p, i) => Math.max(3, Math.round(Math.hypot(p.x - stops[i].x, p.y - stops[i].y) / 8))), stops.at(-1).walking];
}
plans.forEach(p => {
  p.walking = Math.max(...getPlanPlaces(p).map(s => s.walking));
  p.travelMinutes = routeLegs(p).reduce((a,b) => a+b, 0);
  p.duration = p.travelMinutes + p.activities.reduce((sum,a) => sum + a.minutes, 0);
});

export function evaluatePlan(plan, { gapMinutes = 90, startMinute = 720, crowdOverrides = {} } = {}) {
  const stops = getPlanPlaces(plan);
  const legs = routeLegs(plan);
  const occupancy = p => crowdOverrides[p.id] ?? p.crowd;
  const wait = p => p.servesFood ? ({ low: 0, medium: 5, high: 12 }[occupancy(p)]) : 0;
  const waiting = stops.reduce((sum,p) => sum + wait(p), 0);
  const stay = plan.activities.reduce((sum,a) => sum + a.minutes, 0);
  const travel = legs.reduce((a,b) => a+b, 0);
  let cursor = startMinute;
  const timeline = [{ time: cursor, label: 'Εκκίνηση από τη σχολή' }];
  stops.forEach((p, i) => {
    cursor += legs[i];
    const minutes = plan.activities.filter(a => a.placeId === p.id).reduce((sum,a) => sum+a.minutes,0);
    timeline.push({ time: cursor, label: `${p.name} · ${minutes}′ παραμονή${wait(p) ? ` + ${wait(p)}′ αναμονή` : ''}` });
    cursor += wait(p) + minutes;
  });
  const departure = cursor;
  cursor += legs.at(-1);
  timeline.push({ time: cursor, label: 'Επιστροφή · Αίθουσα Β1' });
  return { ...plan, travelMinutes: travel, waiting, stay, duration: travel + waiting + stay,
    gapMinutes, startMinute, returnMinute: cursor, departure, buffer: startMinute + gapMinutes - cursor,
    timeline, legs, highCrowd: stops.some(p => occupancy(p) === 'high'),
    maxCrowd: stops.some(p => occupancy(p) === 'high') ? 'high' : stops.some(p => occupancy(p) === 'medium') ? 'medium' : 'low' };
}

/** Deterministic, explainable prototype ranking; all points are shown in the UI. */
export function recommendPlans({ mood = 'study', budget = 2, preferences = defaultPreferences,
  skippedIds = [], gapMinutes = 90, startMinute = 720, hasFood = false,
  avoidCrowds = false, energy = 'medium', crowdOverrides = {} } = {}) {
  const maxPrice = budgetOptions.find(b => b.id === budget)?.max ?? 8;
  return plans.filter(p => p.price <= maxPrice && p.walking <= preferences.maxWalking)
    .filter(p => !skippedIds.includes(p.id) && (p.id !== 'p10' || hasFood))
    .map(p => evaluatePlan(p, { gapMinutes, startMinute, crowdOverrides }))
    .filter(p => !avoidCrowds || !p.highCrowd)
    // Exclude clearly impossible plans; show up to 5 minutes over with a warning and disabled acceptance.
    .filter(p => p.duration <= gapMinutes + 5)
    .map(p => {
      const factors = [{ points: 50, text: 'Βασική βαθμολογία' }];
      const add = (points, text) => factors.push({ points, text });
      add(p.mood === mood ? 30 : -20, p.mood === mood ? `Ταιριάζει με διάθεση: ${moods.find(m => m.id === mood).label}` : 'Διαφορετική διάθεση');
      add(10, `Εντός ορίου εξόδων (${p.price}€)`);
      add(p.buffer >= 10 ? 8 : p.buffer >= 0 ? -5 : -20, p.buffer >= 10 ? 'Χωράει άνετα στο κενό' : p.buffer >= 0 ? 'Μικρό περιθώριο επιστροφής' : 'Υπερβαίνει το διαθέσιμο κενό');
      const quietMood = mood === 'study' || mood === 'relax';
      if (p.maxCrowd !== 'low') add(p.highCrowd ? (quietMood ? -15 : -8) : -3, `Συνωστισμός: ${crowdLabels[p.maxCrowd]} (${p.waiting}′ αναμονή)`);
      if (p.waiting && (gapMinutes <= 60 || p.buffer < 10)) add(-10, 'Η αναμονή περιορίζει το μικρό κενό');
      if (preferences.quietPlaces && quietMood) add(p.quiet ? 2 : -5, p.quiet ? 'Ήσυχο περιβάλλον' : 'Ο χώρος δεν είναι ήσυχος');
      if (energy === 'low') add(p.walking <= 8 && p.quiet ? 5 : -5, p.walking <= 8 && p.quiet ? 'Κοντινό και ήσυχο για χαμηλή ενέργεια' : 'Περισσότερη μετακίνηση ή θόρυβος');
      if (p.id === 'p10' && mood === 'food') add(12, 'Έχεις ήδη φαγητό μαζί σου');
      const raw = factors.reduce((sum,f) => sum + f.points,0);
      const score = Math.max(0, Math.min(99, raw));
      if (score !== raw) add(score - raw, 'Προσαρμογή στην κλίμακα 0–99');
      return { ...p, score, factors };
    }).sort((a,b) => b.score - a.score || a.id.localeCompare(b.id));
}
