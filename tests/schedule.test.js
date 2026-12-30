import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  DEFAULT_SCHEDULES_BY_UNI,
  buildDayTimeline,
  exportScheduleCsv,
  exportScheduleIcs,
  listWeeklyGaps,
  parseCsvSchedule,
  parseIcsSchedule,
  reconcileWeeklyPlans,
  resolveWeeklyPlanEntries,
  validateCourseInput,
} from '../src/schedule.js';

test('validateCourseInput rejects decreasing, zero, <30m, out-of-hours, and overlapping classes', () => {
  const existing = [
    { id: 'c1', day: 0, startMin: 600, endMin: 720, title: 'Βάσεις Δεδομένων', room: 'Α1', skipped: false },
  ];

  // Φθίνουσα σειρά ωρών (14:00 -> 12:00)
  const decreasing = validateCourseInput({ day: 0, start: '14:00', end: '12:00', title: 'Αλγόριθμοι' }, existing);
  assert.equal(decreasing.ok, false);

  // Μηδενική διάρκεια (12:00 -> 12:00)
  const zero = validateCourseInput({ day: 0, start: '12:00', end: '12:00', title: 'Αλγόριθμοι' }, existing);
  assert.equal(zero.ok, false);

  // Πολύ μικρή διάρκεια (<30′)
  const tooShort = validateCourseInput({ day: 0, start: '12:00', end: '12:15', title: 'Αλγόριθμοι' }, existing);
  assert.equal(tooShort.ok, false);

  // Εκτός ωραρίου σχολής (07:30 ή 22:00)
  assert.equal(
    validateCourseInput({ day: 0, start: '07:30', end: '09:30', title: 'Πρωινό' }, existing).ok,
    false,
  );
  assert.equal(
    validateCourseInput({ day: 0, start: '19:30', end: '21:30', title: 'Βραδινό' }, existing).ok,
    false,
  );

  // Επικάλυψη με το 10:00–12:00
  const overlap = validateCourseInput({ day: 0, start: '11:00', end: '13:00', title: 'Στατιστική' }, existing);
  assert.equal(overlap.ok, false);

  // Συνεχόμενο μάθημα 12:00–14:00 επιτρέπεται κανονικά
  const backToBack = validateCourseInput({ day: 0, start: '12:00', end: '14:00', title: 'Στατιστική' }, existing);
  assert.equal(backToBack.ok, true);

  // Επεξεργασία του ίδιου μαθήματος (editingId='c1') δεν συγκρούεται με τον εαυτό του
  const selfEdit = validateCourseInput(
    { day: 0, start: '10:30', end: '12:30', title: 'Βάσεις Δεδομένων ΙΙ' },
    existing,
    'c1',
  );
  assert.equal(selfEdit.ok, true);
});

test('buildDayTimeline computes real gaps and handles removing first or middle classes properly', () => {
  // Κυριακή (day=6) χωρίς μαθήματα -> κανένα ψεύτικο κενό ή διάλεξη
  const sunday = buildDayTimeline(DEFAULT_SCHEDULES_BY_UNI.aueb, 6);
  assert.equal(sunday.gaps.length, 0);
  assert.equal(sunday.items.length, 1);
  assert.equal(sunday.items[0].type, 'empty-day');

  // Τρία συνεχόμενα δίωρα: 09:00–11:00, 11:00–13:00, 13:00–15:00 -> 0 κενά
  const threeClasses = [
    { id: 'm1', day: 0, startMin: 540, endMin: 660, title: 'Μάθημα 1', skipped: false },
    { id: 'm2', day: 0, startMin: 660, endMin: 780, title: 'Μάθημα 2', skipped: false },
    { id: 'm3', day: 0, startMin: 780, endMin: 900, title: 'Μάθημα 3', skipped: false },
  ];
  assert.equal(buildDayTimeline(threeClasses, 0).gaps.length, 0);

  // Αν ο φοιτητής σταματήσει να παρακολουθεί το μεσαίο μάθημα (11:00–13:00) -> δημιουργείται κενό 120′!
  const middlePaused = threeClasses.map(c => (c.id === 'm2' ? { ...c, skipped: true } : c));
  const midTimeline = buildDayTimeline(middlePaused, 0);
  assert.equal(midTimeline.gaps.length, 1);
  assert.equal(midTimeline.gaps[0].startMin, 660);
  assert.equal(midTimeline.gaps[0].endMin, 780);
  assert.equal(midTimeline.gaps[0].durationMin, 120);
  assert.equal(midTimeline.pausedCourses.length, 1);

  // Αν ο φοιτητής αφαιρέσει και το πρώτο μάθημα (μένει μόνο 13:00–15:00) -> ΔΕΝ είναι στη σχολή πριν τις 13:00 (0 κενά!)
  const onlyAfternoon = [threeClasses[2]];
  const lateStart = buildDayTimeline(onlyAfternoon, 0);
  assert.equal(lateStart.gaps.length, 0);
  assert.equal(lateStart.items[0].type, 'off-campus-before');
  assert.equal(lateStart.items[0].untilMin, 780);
  assert.equal(lateStart.items[1].type, 'course');
  assert.equal(lateStart.items[2].type, 'day-end');
});

test('parseCsvSchedule & exportScheduleCsv round-trip Greek schedules and reject invalid rows', () => {
  const csvSample = [
    'Ημέρα;Έναρξη;Λήξη;Μάθημα;Αίθουσα',
    'Δευτέρα;09:00;11:00;Ανάλυση Δεδομένων;Αμφ. Α',
    'Δευτέρα;12:30;14:30;Μηχανική Μάθηση;Αίθουσα 2',
    'Δευτέρα;16:00;15:00;Άκυρο Φθίνον Μάθημα;Α1',
  ].join('\n');

  const parsed = parseCsvSchedule(csvSample);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.courses.length, 2);
  assert.equal(parsed.skippedCount, 1);

  const dayTimeline = buildDayTimeline(parsed.courses, 0);
  assert.equal(dayTimeline.gaps.length, 1);
  assert.equal(dayTimeline.gaps[0].durationMin, 90);

  const exported = exportScheduleCsv(parsed.courses);
  const reParsed = parseCsvSchedule(exported);
  assert.equal(reParsed.ok, true);
  assert.equal(reParsed.courses.length, 2);
});

test('parseIcsSchedule & exportScheduleIcs support folded lines, RRULE BYDAY, and deduplication', () => {
  const icsText = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    'DTSTART:20261005T090000',
    'DTEND:20261005T110000',
    'RRULE:FREQ=WEEKLY;BYDAY=MO,WE',
    'SUMMARY:Αναλυτική ',
    ' Ιστού',
    'LOCATION:Αμφ. Αντωνιάδου',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART:20261012T090000',
    'DTEND:20261012T110000',
    'SUMMARY:Αναλυτική Ιστού',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const parsed = parseIcsSchedule(icsText);
  assert.equal(parsed.ok, true);
  // MO (0) + WE (2), ενώ το επαναλαμβανόμενο event της επόμενης Δευτέρας συγχωνεύεται
  assert.equal(parsed.courses.length, 2);
  assert.deepEqual(
    parsed.courses.map(c => c.day),
    [0, 2],
  );
  assert.equal(parsed.courses[0].title, 'Αναλυτική Ιστού');

  const exportedIcs = exportScheduleIcs(DEFAULT_SCHEDULES_BY_UNI.aueb, 'ΟΠΑ');
  const roundTrip = parseIcsSchedule(exportedIcs);
  assert.equal(roundTrip.ok, true);
  assert.equal(roundTrip.courses.length, DEFAULT_SCHEDULES_BY_UNI.aueb.length);
});

test('weekly gap plans embed into schedule gaps, prune deleted gaps, and flag shrunk gaps', () => {
  const courses = [
    { id: 'c1', day: 0, startMin: 540, endMin: 660, title: 'Μάθημα Α', skipped: false },
    { id: 'c2', day: 0, startMin: 750, endMin: 870, title: 'Μάθημα Β', skipped: false },
    { id: 'c3', day: 2, startMin: 600, endMin: 720, title: 'Μάθημα Γ', skipped: false },
    { id: 'c4', day: 2, startMin: 810, endMin: 930, title: 'Μάθημα Δ', skipped: false },
  ];

  const gaps = listWeeklyGaps(courses);
  assert.equal(gaps.length, 2);

  const savedPlans = {
    [gaps[0].id]: { id: 'p-mon', title: 'Καφές Δευτέρας', duration: 60, legs: [5, 5] },
    [gaps[1].id]: { id: 'p-wed', title: 'Διάβασμα Τετάρτης', duration: 75, legs: [6, 6] },
    'gap-nonexistent': { id: 'p-ghost', title: 'Παλιό Κενό', duration: 40 },
  };

  const cleaned = reconcileWeeklyPlans(courses, savedPlans);
  assert.equal('gap-nonexistent' in cleaned, false);
  assert.equal(Object.keys(cleaned).length, 2);

  const entries = resolveWeeklyPlanEntries(courses, cleaned);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].fitsInGap, true);
  assert.equal(entries[0].gapDurationMin, 90);
  assert.equal(entries[0].bufferMin, 30);

  // Αν το Μάθημα Δ της Τετάρτης μεταφερθεί νωρίτερα (12:45 αντί 13:30), το κενό μικραίνει σε 45′ (< 75′)
  const shrunkCourses = courses.map(c => (c.id === 'c4' ? { ...c, startMin: 765, endMin: 885 } : c));
  const shrunkEntries = resolveWeeklyPlanEntries(shrunkCourses, cleaned);
  assert.equal(shrunkEntries[1].gapDurationMin, 45);
  assert.equal(shrunkEntries[1].fitsInGap, false);

  // Αν διαγραφεί το Μάθημα Β της Δευτέρας, το κενό της Δευτέρας εξαφανίζεται και το πλάνο του αφαιρείται
  const withoutMonSecond = courses.filter(c => c.id !== 'c2');
  const afterDelete = reconcileWeeklyPlans(withoutMonSecond, cleaned);
  assert.equal(gaps[0].id in afterDelete, false);
  assert.equal(Object.keys(afterDelete).length, 1);
});
