/**
 * UniGap V3 — Διαχείριση Ωρολογίου Προγράμματος Φοιτητή, Αυτόματος Υπολογισμός Κενών
 * και Εισαγωγή/Εξαγωγή Αρχείων Ημερολογίου (.ics / .csv).
 */

import { DAY_NAMES_EL } from './api.js';
import { timeLabel } from './mockData.js';

export const DAY_SHORT_EL = ['Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ', 'Κυρ'];

export const MIN_SCHEDULE_MINUTE = 8 * 60;  // 08:00
export const MAX_SCHEDULE_MINUTE = 21 * 60; // 21:00
export const MIN_COURSE_DURATION = 30;      // 30 λεπτά
export const MAX_COURSE_DURATION = 360;     // 6 ώρες
export const MIN_ACTIONABLE_GAP = 30;       // Ελάχιστο κενό για πρόταση εξόδου UniGap

/** Ρεαλιστικά προεπιλεγμένα εβδομαδιαία προγράμματα ανά πανεπιστήμιο (Σάββατο & Κυριακή κενά). */
export const DEFAULT_SCHEDULES_BY_UNI = {
  aueb: [
    { id: 'aueb-mon-1', day: 0, startMin: 540, endMin: 660, title: 'Ανάλυση Δεδομένων ΙΙ', room: 'Αμφ. Αντωνιάδου', skipped: false },
    { id: 'aueb-mon-2', day: 0, startMin: 750, endMin: 870, title: 'Πληροφοριακά Συστήματα', room: 'Αίθουσα Α21', skipped: false },
    { id: 'aueb-tue-1', day: 1, startMin: 600, endMin: 720, title: 'Βάσεις Δεδομένων', room: 'Αμφ. Δεριγνύ', skipped: false },
    { id: 'aueb-tue-2', day: 1, startMin: 810, endMin: 930, title: 'Οικονομετρία', room: 'Αίθουσα Β12', skipped: false },
    { id: 'aueb-wed-1', day: 2, startMin: 630, endMin: 750, title: 'Αλγόριθμοι & Πολυπλοκότητα', room: 'Αμφ. Αντωνιάδου', skipped: false },
    { id: 'aueb-wed-2', day: 2, startMin: 840, endMin: 960, title: 'Αναλυτική Ιστού', room: 'Αίθουσα Γ14', skipped: false },
    { id: 'aueb-wed-3', day: 2, startMin: 1050, endMin: 1170, title: 'Επιχειρησιακή Έρευνα', room: 'Αίθουσα Α11', skipped: false },
    { id: 'aueb-thu-1', day: 3, startMin: 540, endMin: 660, title: 'Στατιστική Συμπερασματολογία', room: 'Αμφ. Β', skipped: false },
    { id: 'aueb-thu-2', day: 3, startMin: 720, endMin: 840, title: 'Διοίκηση Έργων Πληροφορικής', room: 'Αίθουσα Α22', skipped: false },
    { id: 'aueb-fri-1', day: 4, startMin: 660, endMin: 780, title: 'Εργαστήριο Μηχανικής Μάθησης', room: 'Εργ. Υπολογιστών 2', skipped: false },
    { id: 'aueb-fri-2', day: 4, startMin: 870, endMin: 990, title: 'Ψηφιακή Καινοτομία', room: 'Αίθουσα Δ2', skipped: false },
  ],
  unipi: [
    { id: 'unipi-mon-1', day: 0, startMin: 540, endMin: 660, title: 'Τεχνητή Νοημοσύνη', room: 'Αμφ. 301', skipped: false },
    { id: 'unipi-mon-2', day: 0, startMin: 750, endMin: 870, title: 'Δίκτυα Υπολογιστών', room: 'Αίθουσα 204', skipped: false },
    { id: 'unipi-tue-1', day: 1, startMin: 600, endMin: 720, title: 'Ασφάλεια Πληροφοριακών Συστημάτων', room: 'Αμφ. Γ', skipped: false },
    { id: 'unipi-tue-2', day: 1, startMin: 810, endMin: 930, title: 'Χρηματοοικονομική Ανάλυση', room: 'Αίθουσα 105', skipped: false },
    { id: 'unipi-wed-1', day: 2, startMin: 630, endMin: 750, title: 'Μηχανική Λογισμικού', room: 'Αμφ. 301', skipped: false },
    { id: 'unipi-wed-2', day: 2, startMin: 840, endMin: 960, title: 'Συστήματα Υποστήριξης Αποφάσεων', room: 'Αίθουσα 202', skipped: false },
    { id: 'unipi-wed-3', day: 2, startMin: 1050, endMin: 1170, title: 'Εξόρυξη Δεδομένων', room: 'Εργ. Πληροφορικής', skipped: false },
    { id: 'unipi-thu-1', day: 3, startMin: 540, endMin: 660, title: 'Λειτουργικά Συστήματα', room: 'Αίθουσα 108', skipped: false },
    { id: 'unipi-thu-2', day: 3, startMin: 720, endMin: 840, title: 'Ναυτιλιακή Οικονομική', room: 'Αμφ. Α', skipped: false },
    { id: 'unipi-fri-1', day: 4, startMin: 660, endMin: 780, title: 'Ανάπτυξη Διαδικτυακών Εφαρμογών', room: 'Εργ. 2', skipped: false },
    { id: 'unipi-fri-2', day: 4, startMin: 870, endMin: 990, title: 'Ηλεκτρονικό Επιχειρείν', room: 'Αίθουσα 303', skipped: false },
  ],
  ekpa_law: [
    { id: 'ekpa-mon-1', day: 0, startMin: 540, endMin: 660, title: 'Συνταγματικό Δίκαιο', room: 'Αμφ. Σαριπόλου', skipped: false },
    { id: 'ekpa-mon-2', day: 0, startMin: 750, endMin: 870, title: 'Γενικές Αρχές Αστικού Δικαίου', room: 'Αίθουσα 1', skipped: false },
    { id: 'ekpa-tue-1', day: 1, startMin: 600, endMin: 720, title: 'Ποινικό Δίκαιο', room: 'Αμφ. Οικονομίδου', skipped: false },
    { id: 'ekpa-tue-2', day: 1, startMin: 810, endMin: 930, title: 'Διοικητικό Δίκαιο', room: 'Αίθουσα 3', skipped: false },
    { id: 'ekpa-wed-1', day: 2, startMin: 630, endMin: 750, title: 'Εμπορικό Δίκαιο', room: 'Αμφ. Σαριπόλου', skipped: false },
    { id: 'ekpa-wed-2', day: 2, startMin: 840, endMin: 960, title: 'Δίκαιο Ευρωπαϊκής Ένωσης', room: 'Αίθουσα 2', skipped: false },
    { id: 'ekpa-wed-3', day: 2, startMin: 1050, endMin: 1170, title: 'Πολιτική Δικονομία', room: 'Αίθουσα 5', skipped: false },
    { id: 'ekpa-thu-1', day: 3, startMin: 540, endMin: 660, title: 'Ενοχικό Δίκαιο', room: 'Αμφ. Οικονομίδου', skipped: false },
    { id: 'ekpa-thu-2', day: 3, startMin: 720, endMin: 840, title: 'Δημόσιο Διεθνές Δίκαιο', room: 'Αίθουσα 4', skipped: false },
    { id: 'ekpa-fri-1', day: 4, startMin: 660, endMin: 780, title: 'Εργατικό Δίκαιο', room: 'Αίθουσα 1', skipped: false },
    { id: 'ekpa-fri-2', day: 4, startMin: 870, endMin: 990, title: 'Φιλοσοφία του Δικαίου', room: 'Αίθουσα 6', skipped: false },
  ],
  panteion: [
    { id: 'pan-mon-1', day: 0, startMin: 540, endMin: 660, title: 'Κοινωνιολογική Θεωρία', room: 'Αμφ. Σάκη Καράγιωργα', skipped: false },
    { id: 'pan-mon-2', day: 0, startMin: 750, endMin: 870, title: 'Πολιτική Επιστήμη', room: 'Αίθουσα Α3', skipped: false },
    { id: 'pan-tue-1', day: 1, startMin: 600, endMin: 720, title: 'Μέθοδοι Κοινωνικής Έρευνας', room: 'Αμφ. 1', skipped: false },
    { id: 'pan-tue-2', day: 1, startMin: 810, endMin: 930, title: 'Διεθνείς Σχέσεις', room: 'Αίθουσα Β2', skipped: false },
    { id: 'pan-wed-1', day: 2, startMin: 630, endMin: 750, title: 'Κοινωνική Ψυχολογία', room: 'Αμφ. Σάκη Καράγιωργα', skipped: false },
    { id: 'pan-wed-2', day: 2, startMin: 840, endMin: 960, title: 'Μέσα Επικοινωνίας & Πολιτισμός', room: 'Αίθουσα Γ1', skipped: false },
    { id: 'pan-wed-3', day: 2, startMin: 1050, endMin: 1170, title: 'Δημόσια Πολιτική', room: 'Αίθουσα Β4', skipped: false },
    { id: 'pan-thu-1', day: 3, startMin: 540, endMin: 660, title: 'Στατιστική στις Κοινωνικές Επιστήμες', room: 'Εργ. Η/Υ', skipped: false },
    { id: 'pan-thu-2', day: 3, startMin: 720, endMin: 840, title: 'Σύγχρονη Ευρωπαϊκή Ιστορία', room: 'Αμφ. 2', skipped: false },
    { id: 'pan-fri-1', day: 4, startMin: 660, endMin: 780, title: 'Πολιτική Οικονομία', room: 'Αίθουσα Α1', skipped: false },
    { id: 'pan-fri-2', day: 4, startMin: 870, endMin: 990, title: 'Ανθρώπινα Δικαιώματα', room: 'Αίθουσα Γ3', skipped: false },
  ],
};

export function cloneDefaultSchedules() {
  const result = {};
  for (const [uni, list] of Object.entries(DEFAULT_SCHEDULES_BY_UNI)) {
    result[uni] = list.map(item => ({ ...item }));
  }
  return result;
}

/** Μετατρέπει συμβολοσειρά "HH:MM" (ή "H:MM") σε λεπτά από τα μεσάνυχτα, ή null αν είναι άκυρη. */
export function parseClockMinutes(str) {
  if (typeof str === 'number' && Number.isFinite(str)) {
    const rounded = Math.round(str);
    return rounded >= 0 && rounded <= 1440 ? rounded : null;
  }
  if (typeof str !== 'string') return null;
  const match = str.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/** Μορφοποιεί λεπτά σε "HH:MM" κατάλληλο για <input type="time">. */
export function formatClockInput(minutes) {
  const safe = Math.max(0, Math.min(1439, Math.round(Number(minutes) || 0)));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export function sortCourses(courses = []) {
  return [...courses].sort((a, b) => a.day - b.day || a.startMin - b.startMin || a.endMin - b.endMin || a.id.localeCompare(b.id));
}

/**
 * Ελέγχει αυστηρά αν ένα μάθημα έχει λογικές ώρες, θετική διάρκεια >= 30′
 * και δεν επικαλύπτεται με άλλο ενεργό μάθημα της ίδιας ημέρας.
 */
export function validateCourseInput(draft, existingCourses = [], editingId = null) {
  const title = String(draft?.title ?? '').trim();
  const room = String(draft?.room ?? '').trim().slice(0, 60);
  const day = Number(draft?.day);

  if (!Number.isInteger(day) || day < 0 || day > 6) {
    return { ok: false, error: 'Επίλεξε έγκυρη ημέρα εβδομάδας.' };
  }
  if (!title) {
    return { ok: false, error: 'Συμπλήρωσε τον τίτλο του μαθήματος.' };
  }

  const startMin = parseClockMinutes(draft?.start ?? draft?.startMin);
  const endMin = parseClockMinutes(draft?.end ?? draft?.endMin);

  if (startMin === null || endMin === null) {
    return { ok: false, error: 'Συμπλήρωσε έγκυρη ώρα έναρξης και λήξης (ΩΩ:ΛΛ).' };
  }
  if (endMin <= startMin) {
    return {
      ok: false,
      error: 'Η ώρα λήξης πρέπει να είναι μεταγενέστερη από την ώρα έναρξης (όχι φθίνουσα ή μηδενική διάρκεια).',
    };
  }
  const duration = endMin - startMin;
  if (duration < MIN_COURSE_DURATION) {
    return {
      ok: false,
      error: `Η διάρκεια του μαθήματος πρέπει να είναι τουλάχιστον ${MIN_COURSE_DURATION} λεπτά.`,
    };
  }
  if (duration > MAX_COURSE_DURATION) {
    return {
      ok: false,
      error: 'Η διάρκεια ενός μαθήματος δεν μπορεί να ξεπερνά τις 6 ώρες.',
    };
  }
  if (startMin < MIN_SCHEDULE_MINUTE || endMin > MAX_SCHEDULE_MINUTE) {
    return {
      ok: false,
      error: 'Το ωράριο μαθημάτων πρέπει να βρίσκεται μεταξύ 08:00 και 21:00.',
    };
  }

  const isSkipped = Boolean(draft?.skipped);
  if (!isSkipped) {
    const conflict = existingCourses.find(
      other =>
        other.id !== editingId &&
        other.day === day &&
        !other.skipped &&
        startMin < other.endMin &&
        endMin > other.startMin,
    );
    if (conflict) {
      return {
        ok: false,
        error: `Επικαλύπτεται χρονικά με το μάθημα «${conflict.title}» (${timeLabel(conflict.startMin)}–${timeLabel(conflict.endMin)}).`,
      };
    }
  }

  return {
    ok: true,
    course: {
      id: editingId || draft?.id || `course-${day}-${startMin}-${Math.random().toString(36).slice(2, 7)}`,
      day,
      startMin,
      endMin,
      title: title.slice(0, 80),
      room,
      skipped: isSkipped,
    },
  };
}

/** Επαληθεύει αποθηκευμένο λεξικό προγραμμάτων από το localStorage. */
export function normalizeStoredSchedules(raw) {
  const defaults = cloneDefaultSchedules();
  if (!raw || typeof raw !== 'object') return defaults;

  const normalized = {};
  for (const uni of Object.keys(defaults)) {
    if (!Array.isArray(raw[uni])) {
      normalized[uni] = defaults[uni];
      continue;
    }
    const cleanList = [];
    for (const item of raw[uni]) {
      const check = validateCourseInput(item, cleanList);
      if (check.ok) cleanList.push(check.course);
    }
    normalized[uni] = sortCourses(cleanList);
  }
  return normalized;
}

/**
 * Κατασκευάζει τη χρονολογική ροή καρτών μιας ημέρας από τα μαθήματα του φοιτητή:
 * - Αν δεν υπάρχουν ενεργά μαθήματα: επιστρέφει κατάσταση εκτός σχολής ('empty-day').
 * - Πριν το πρώτο μάθημα: δεν δημιουργεί ψεύτικο κενό, αλλά ένδειξη προσέλευσης ('off-campus-before').
 * - Ανάμεσα σε δύο ενεργά μαθήματα: υπολογίζει αυτόματα είτε 'gap' (>=30′) είτε 'short-break' (1..29′).
 * - Μετά το τελευταίο μάθημα: ένδειξη λήξης μαθημάτων ('day-end').
 */
export function buildDayTimeline(allCourses = [], day = 0) {
  const dayCourses = sortCourses(allCourses.filter(c => c.day === day));
  const activeCourses = dayCourses.filter(c => !c.skipped);
  const pausedCourses = dayCourses.filter(c => c.skipped);

  if (activeCourses.length === 0) {
    return {
      items: [
        {
          type: 'empty-day',
          id: `empty-${day}`,
          label: `Εκτός σχολής · Δεν υπάρχουν ενεργά μαθήματα την ${DAY_NAMES_EL[day]}`,
        },
      ],
      gaps: [],
      activeCourses: [],
      pausedCourses,
    };
  }

  const items = [];
  const gaps = [];
  const first = activeCourses[0];

  if (first.startMin > MIN_SCHEDULE_MINUTE) {
    items.push({
      type: 'off-campus-before',
      id: `arrival-${day}`,
      untilMin: first.startMin,
      label: `Εκτός σχολής έως τις ${timeLabel(first.startMin)}`,
      detail: 'Δεν προηγείται μάθημα · προσέλευση στη σχολή για την πρώτη διάλεξη.',
    });
  }

  activeCourses.forEach((course, idx) => {
    items.push({
      type: 'course',
      id: course.id,
      startMin: course.startMin,
      endMin: course.endMin,
      durationMin: course.endMin - course.startMin,
      course,
    });

    const next = activeCourses[idx + 1];
    if (next) {
      const diff = next.startMin - course.endMin;
      if (diff >= MIN_ACTIONABLE_GAP) {
        const gapItem = {
          type: 'gap',
          id: `gap-${course.id}-${next.id}`,
          day,
          startMin: course.endMin,
          endMin: next.startMin,
          durationMin: diff,
          recommendedGapMin: Math.min(180, diff),
          prevTitle: course.title,
          nextTitle: next.title,
        };
        items.push(gapItem);
        gaps.push(gapItem);
      } else if (diff > 0) {
        items.push({
          type: 'short-break',
          id: `short-${course.id}-${next.id}`,
          startMin: course.endMin,
          endMin: next.startMin,
          durationMin: diff,
        });
      }
    }
  });

  const last = activeCourses.at(-1);
  items.push({
    type: 'day-end',
    id: `end-${day}`,
    fromMin: last.endMin,
    label: `Λήξη μαθημάτων στις ${timeLabel(last.endMin)}`,
    detail: 'Δεν ακολουθεί άλλο μάθημα στη σχολή.',
  });

  return {
    items,
    gaps,
    activeCourses,
    pausedCourses,
  };
}

/** Επιστρέφει όλα τα ενεργά κενά (>=30′) της εβδομάδας χρονολογικά ταξινομημένα. */
export function listWeeklyGaps(allCourses = []) {
  const gaps = [];
  for (let day = 0; day < 7; day += 1) {
    const timeline = buildDayTimeline(allCourses, day);
    gaps.push(...timeline.gaps);
  }
  return gaps;
}

/**
 * Καθαρίζει αποθηκευμένα πλάνα κενών όταν αλλάζουν/διαγράφονται μαθήματα:
 * κρατά μόνο όσα gapId συνεχίζουν να υπάρχουν ως ενεργά κενά στο πρόγραμμα.
 */
export function reconcileWeeklyPlans(allCourses = [], plansByGapId = {}) {
  if (!plansByGapId || typeof plansByGapId !== 'object') return {};
  const validGaps = new Map(listWeeklyGaps(allCourses).map(g => [g.id, g]));
  const next = {};
  for (const [gapId, plan] of Object.entries(plansByGapId)) {
    if (plan && validGaps.has(gapId)) {
      next[gapId] = plan;
    }
  }
  return next;
}

/**
 * Συνθέτει τη λίστα των επιλεγμένων πλάνων της εβδομάδας (ταξινομημένη ανά ημέρα & ώρα),
 * υπολογίζοντας αν κάθε πλάνο εξακολουθεί να χωράει στη διάρκεια του κενού του.
 */
export function resolveWeeklyPlanEntries(allCourses = [], plansByGapId = {}) {
  if (!plansByGapId || typeof plansByGapId !== 'object') return [];
  const entries = [];
  for (const gap of listWeeklyGaps(allCourses)) {
    const plan = plansByGapId[gap.id];
    if (!plan) continue;
    const planDuration = Number(plan.duration ?? plan.plan_duration_min ?? 0);
    const lastWalkLeg = Array.isArray(plan.legs) && plan.legs.length > 0 ? plan.legs.at(-1) : 0;
    const returnMinute = gap.startMin + planDuration;
    entries.push({
      gapId: gap.id,
      day: gap.day,
      startMin: gap.startMin,
      endMin: gap.endMin,
      gapDurationMin: gap.durationMin,
      recommendedGapMin: gap.recommendedGapMin,
      prevTitle: gap.prevTitle,
      nextTitle: gap.nextTitle,
      fitsInGap: planDuration <= gap.durationMin,
      bufferMin: gap.durationMin - planDuration,
      returnMinute,
      departureMinute: Math.max(gap.startMin, returnMinute - lastWalkLeg),
      plan,
    });
  }
  return entries;
}

// ---------------------------------------------------------------------------
// Εισαγωγή & Εξαγωγή Προγράμματος (.csv και .ics)
// ---------------------------------------------------------------------------

function stripAccentsLower(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const DAY_TOKEN_MAP = {
  δευτερα: 0, δευτ: 0, δευ: 0, monday: 0, mon: 0, mo: 0,
  τριτη: 1, τρι: 1, tuesday: 1, tue: 1, tu: 1,
  τεταρτη: 2, τετ: 2, wednesday: 2, wed: 2, we: 2,
  πεμπτη: 3, πεμ: 3, thursday: 3, thu: 3, th: 3,
  παρασκευη: 4, παρ: 4, friday: 4, fri: 4, fr: 4,
  σαββατο: 5, σαβ: 5, saturday: 5, sat: 5, sa: 5,
  κυριακη: 6, κυρ: 6, sunday: 6, sun: 6, su: 6,
};

export function parseDayToken(token) {
  const clean = stripAccentsLower(token).replace(/\./g, '');
  if (!clean) return null;
  if (DAY_TOKEN_MAP[clean] !== undefined) return DAY_TOKEN_MAP[clean];
  if (/^[1-7]$/.test(clean)) return Number(clean) - 1;
  return null;
}

function splitCsvLine(line, delimiter) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/** Εισάγει μαθήματα από αρχείο .csv (υποστηρίζει ',' ή ';', ελληνικές/αγγλικές επικεφαλίδες). */
export function parseCsvSchedule(text) {
  const cleanText = String(text ?? '').replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    return { ok: false, error: 'Το αρχείο CSV είναι κενό.', courses: [], skippedCount: 0 };
  }

  const lines = cleanText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#'));
  if (lines.length === 0) {
    return { ok: false, error: 'Δεν βρέθηκαν γραμμές στο αρχείο CSV.', courses: [], skippedCount: 0 };
  }

  const firstLine = lines[0];
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const delimiter = tabCount > semiCount && tabCount > commaCount ? '\t' : semiCount >= commaCount && semiCount > 0 ? ';' : ',';

  const firstCells = splitCsvLine(firstLine, delimiter);
  const firstHeaderNorm = firstCells.map(stripAccentsLower);
  const hasHeader =
    parseDayToken(firstCells[0]) === null &&
    firstHeaderNorm.some(h =>
      ['ημερα', 'μερα', 'day', 'weekday', 'μαθημα', 'τιτλος', 'title', 'course'].includes(h),
    );

  let idxDay = 0;
  let idxStart = 1;
  let idxEnd = 2;
  let idxRange = -1;
  let idxTitle = 3;
  let idxRoom = 4;

  if (hasHeader) {
    idxDay = firstHeaderNorm.findIndex(h => ['ημερα', 'μερα', 'day', 'weekday'].includes(h));
    idxStart = firstHeaderNorm.findIndex(h => ['εναρξη', 'απο', 'start', 'start_time', 'from'].includes(h));
    idxEnd = firstHeaderNorm.findIndex(h => ['ληξη', 'εως', 'end', 'end_time', 'to'].includes(h));
    idxRange = firstHeaderNorm.findIndex(h => ['ωρα', 'ωρες', 'time', 'hours'].includes(h));
    idxTitle = firstHeaderNorm.findIndex(h => ['μαθημα', 'τιτλος', 'title', 'course', 'subject', 'name'].includes(h));
    idxRoom = firstHeaderNorm.findIndex(h => ['αιθουσα', 'αμφιθεατρο', 'room', 'location', 'place'].includes(h));
  }

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const courses = [];
  let skippedCount = 0;

  dataLines.forEach((line, rowIdx) => {
    const cells = splitCsvLine(line, delimiter);
    const dayVal = idxDay >= 0 ? parseDayToken(cells[idxDay]) : null;

    let startStr = idxStart >= 0 ? cells[idxStart] : '';
    let endStr = idxEnd >= 0 ? cells[idxEnd] : '';

    if ((!startStr || !endStr) && idxRange >= 0 && cells[idxRange]) {
      const parts = cells[idxRange].split(/\s*[-–—]\s*/);
      if (parts.length === 2) {
        [startStr, endStr] = parts;
      }
    } else if (!hasHeader && cells.length >= 3 && cells[1]?.includes('-')) {
      const parts = cells[1].split(/\s*[-–—]\s*/);
      if (parts.length === 2) {
        [startStr, endStr] = parts;
        idxTitle = 2;
        idxRoom = 3;
      }
    }

    const titleVal = idxTitle >= 0 ? cells[idxTitle] : '';
    const roomVal = idxRoom >= 0 ? cells[idxRoom] ?? '' : '';

    const check = validateCourseInput(
      {
        id: `csv-${rowIdx + 1}-${dayVal ?? 'x'}`,
        day: dayVal,
        start: startStr,
        end: endStr,
        title: titleVal,
        room: roomVal,
      },
      courses,
    );

    if (check.ok) {
      courses.push(check.course);
    } else {
      skippedCount += 1;
    }
  });

  if (courses.length === 0) {
    return {
      ok: false,
      error: 'Δεν βρέθηκαν έγκυρα μαθήματα στο CSV (έλεγξε ημέρες, ωράριο 08:00–21:00 και ότι η λήξη > έναρξη).',
      courses: [],
      skippedCount,
    };
  }

  return {
    ok: true,
    courses: sortCourses(courses),
    skippedCount,
  };
}

function unescapeIcsText(val = '') {
  return val
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcsDateTime(rawValue) {
  const clean = String(rawValue ?? '').trim();
  const match = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const dayOfMonth = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const isUtc = Boolean(match[7]);

  if (isUtc) {
    const utcDate = new Date(Date.UTC(year, month - 1, dayOfMonth, hour, minute, 0));
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Athens',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(utcDate);
      const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
      const wkMap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
      if (wkMap[map.weekday] !== undefined) {
        return {
          day: wkMap[map.weekday],
          minutes: (Number(map.hour) % 24) * 60 + Number(map.minute),
        };
      }
    } catch {
      // fallback below
    }
  }

  const localDate = new Date(year, month - 1, dayOfMonth, hour, minute, 0);
  const pythonDay = (localDate.getDay() + 6) % 7;
  return {
    day: pythonDay,
    minutes: hour * 60 + minute,
  };
}

const ICS_BYDAY_MAP = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };

/** Εισάγει εβδομαδιαία μαθήματα από αρχείο ημερολογίου .ics (Google Calendar / Outlook / e-class). */
export function parseIcsSchedule(text) {
  const unfolded = String(text ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r?\n[ \t]/g, '');
  if (!unfolded.includes('BEGIN:VEVENT')) {
    return {
      ok: false,
      error: 'Το αρχείο .ics δεν περιέχει γεγονότα ημερολογίου (VEVENT).',
      courses: [],
      skippedCount: 0,
    };
  }

  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const courses = [];
  const seenSignatures = new Set();
  let skippedCount = 0;

  blocks.forEach((rawBlock, idx) => {
    const block = rawBlock.split('END:VEVENT')[0] ?? '';
    const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    let summary = '';
    let location = '';
    let dtStartRaw = '';
    let dtEndRaw = '';
    let rruleRaw = '';

    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx < 0) continue;
      const propPart = line.slice(0, colonIdx);
      const valPart = line.slice(colonIdx + 1);
      const propName = propPart.split(';')[0].toUpperCase();

      if (propName === 'SUMMARY') summary = unescapeIcsText(valPart);
      else if (propName === 'LOCATION') location = unescapeIcsText(valPart);
      else if (propName === 'DTSTART') dtStartRaw = valPart;
      else if (propName === 'DTEND') dtEndRaw = valPart;
      else if (propName === 'RRULE') rruleRaw = valPart;
    }

    const startParsed = parseIcsDateTime(dtStartRaw);
    const endParsed = parseIcsDateTime(dtEndRaw);
    if (!startParsed || !endParsed || !summary) {
      skippedCount += 1;
      return;
    }

    let targetDays = [startParsed.day];
    const byDayMatch = rruleRaw.match(/BYDAY=([A-Z,]+)/i);
    if (byDayMatch) {
      const parsedDays = byDayMatch[1]
        .toUpperCase()
        .split(',')
        .map(code => ICS_BYDAY_MAP[code.slice(-2)])
        .filter(d => d !== undefined);
      if (parsedDays.length > 0) targetDays = [...new Set(parsedDays)];
    }

    for (const day of targetDays) {
      const signature = `${day}|${startParsed.minutes}|${endParsed.minutes}|${stripAccentsLower(summary)}`;
      if (seenSignatures.has(signature)) continue;
      seenSignatures.add(signature);

      const check = validateCourseInput(
        {
          id: `ics-${idx + 1}-${day}-${startParsed.minutes}`,
          day,
          startMin: startParsed.minutes,
          endMin: endParsed.minutes,
          title: summary,
          room: location,
        },
        courses,
      );

      if (check.ok) {
        courses.push(check.course);
      } else {
        skippedCount += 1;
      }
    }
  });

  if (courses.length === 0) {
    return {
      ok: false,
      error: 'Δεν βρέθηκαν έγκυρα μαθήματα εντός πανεπιστημιακού ωραρίου (08:00–21:00) στο αρχείο .ics.',
      courses: [],
      skippedCount,
    };
  }

  return {
    ok: true,
    courses: sortCourses(courses),
    skippedCount,
  };
}

/** Εξάγει τα μαθήματα της σχολής σε καθαρό αρχείο CSV (με ';' για άμεσο άνοιγμα σε ελληνικό Excel). */
export function exportScheduleCsv(courses = []) {
  const header = 'Ημέρα;Έναρξη;Λήξη;Μάθημα;Αίθουσα';
  const rows = sortCourses(courses).map(c => {
    const safeTitle = c.title.includes(';') ? `"${c.title.replace(/"/g, '""')}"` : c.title;
    const safeRoom = (c.room || '').includes(';') ? `"${c.room.replace(/"/g, '""')}"` : c.room || '';
    return `${DAY_NAMES_EL[c.day]};${formatClockInput(c.startMin)};${formatClockInput(c.endMin)};${safeTitle};${safeRoom}`;
  });
  return `\uFEFF${[header, ...rows].join('\r\n')}\r\n`;
}

const ICS_DAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Εξάγει τα μαθήματα σε πρότυπο εβδομαδιαίο αρχείο ημερολογίου .ics. */
export function exportScheduleIcs(courses = [], campusShortName = 'UniGap') {
  const baseMondayDay = 5; // 2026-10-05 είναι Δευτέρα
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//UniGap//Schedule ${campusShortName}//EL`,
    'CALSCALE:GREGORIAN',
  ];

  sortCourses(courses).forEach(c => {
    const dd = String(baseMondayDay + c.day).padStart(2, '0');
    const sh = String(Math.floor(c.startMin / 60)).padStart(2, '0');
    const sm = String(c.startMin % 60).padStart(2, '0');
    const eh = String(Math.floor(c.endMin / 60)).padStart(2, '0');
    const em = String(c.endMin % 60).padStart(2, '0');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${c.id}@unigap.local`,
      `DTSTART:202610${dd}T${sh}${sm}00`,
      `DTEND:202610${dd}T${eh}${em}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAY_CODES[c.day]}`,
      `SUMMARY:${c.title.replace(/([,;])/g, '\\$1')}`,
      ...(c.room ? [`LOCATION:${c.room.replace(/([,;])/g, '\\$1')}`] : []),
      'END:VEVENT',
    );
  });

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
