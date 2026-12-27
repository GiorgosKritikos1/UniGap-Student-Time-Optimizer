import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DAY_NAMES_EL } from '../api.js';
import { timeLabel } from '../mockData.js';
import {
  DAY_SHORT_EL,
  buildDayTimeline,
  exportScheduleCsv,
  exportScheduleIcs,
  formatClockInput,
  parseCsvSchedule,
  parseIcsSchedule,
  sortCourses,
  validateCourseInput,
} from '../schedule.js';

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ScheduleEditor({
  campus,
  courses = [],
  onCoursesChange,
  onResetSchedule,
  timing,
  gapMinutes,
  onSelectGap,
  onOpenPlans,
  onToast,
}) {
  const [selectedDay, setSelectedDay] = useState(timing.day_of_week);
  const [editingId, setEditingId] = useState(null); // 'new' ή course.id
  const [draft, setDraft] = useState({
    title: '',
    room: '',
    start: '10:00',
    end: '12:00',
  });
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  // Όταν αλλάζει η ημέρα από τα σενάρια ώρας της Αρχικής, συγχρονίζουμε την προβαλλόμενη ημέρα
  useEffect(() => {
    setSelectedDay(timing.day_of_week);
    setEditingId(null);
    setFormError('');
  }, [timing.day_of_week, campus.id]);

  const timeline = buildDayTimeline(courses, selectedDay);

  const countByDay = DAY_SHORT_EL.map(
    (_, idx) => courses.filter(c => c.day === idx && !c.skipped).length,
  );

  const openAddForm = () => {
    const lastEnd = timeline.activeCourses.at(-1)?.endMin ?? 540;
    const suggestedStart = Math.min(1140, Math.max(480, lastEnd + (timeline.activeCourses.length ? 60 : 0)));
    const suggestedEnd = Math.min(1260, suggestedStart + 120);
    setDraft({
      title: '',
      room: '',
      start: formatClockInput(suggestedStart),
      end: formatClockInput(suggestedEnd),
    });
    setEditingId('new');
    setFormError('');
  };

  const openEditForm = course => {
    setDraft({
      title: course.title,
      room: course.room || '',
      start: formatClockInput(course.startMin),
      end: formatClockInput(course.endMin),
    });
    setEditingId(course.id);
    setFormError('');
  };

  const cancelForm = () => {
    setEditingId(null);
    setFormError('');
  };

  const saveForm = e => {
    e.preventDefault();
    const isNew = editingId === 'new';
    const check = validateCourseInput(
      {
        day: selectedDay,
        title: draft.title,
        room: draft.room,
        start: draft.start,
        end: draft.end,
        skipped: false,
      },
      courses,
      isNew ? null : editingId,
    );

    if (!check.ok) {
      setFormError(check.error);
      return;
    }

    const updated = isNew
      ? sortCourses([...courses, check.course])
      : sortCourses(courses.map(c => (c.id === editingId ? check.course : c)));

    onCoursesChange(updated);
    setEditingId(null);
    setFormError('');
    onToast?.(isNew ? `Προστέθηκε: ${check.course.title}` : `Ενημερώθηκε: ${check.course.title}`);
  };

  const handleToggleSkip = course => {
    const nextSkipped = !course.skipped;
    if (!nextSkipped) {
      const check = validateCourseInput({ ...course, skipped: false }, courses, course.id);
      if (!check.ok) {
        setFormError(check.error);
        onToast?.(check.error);
        return;
      }
    }
    const updated = sortCourses(
      courses.map(c => (c.id === course.id ? { ...c, skipped: nextSkipped } : c)),
    );
    onCoursesChange(updated);
    setFormError('');
    onToast?.(
      nextSkipped
        ? `Σε παύση το «${course.title}» — τα κενά της ημέρας ενημερώθηκαν.`
        : `Ενεργοποιήθηκε ξανά το «${course.title}».`,
    );
  };

  const handleDelete = course => {
    const updated = courses.filter(c => c.id !== course.id);
    onCoursesChange(updated);
    if (editingId === course.id) cancelForm();
    onToast?.(`Αφαιρέθηκε το μάθημα «${course.title}».`);
  };

  const handleFileImport = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const lowerName = file.name.toLowerCase();
      const isIcs = lowerName.endsWith('.ics') || text.includes('BEGIN:VCALENDAR');
      const parsed = isIcs ? parseIcsSchedule(text) : parseCsvSchedule(text);

      if (!parsed.ok) {
        setFormError(parsed.error);
        onToast?.(parsed.error);
        return;
      }

      onCoursesChange(parsed.courses);
      setFormError('');
      const firstImportedDay = parsed.courses[0]?.day ?? selectedDay;
      setSelectedDay(firstImportedDay);
      const extraNote = parsed.skippedCount > 0 ? ` (${parsed.skippedCount} παραλείφθηκαν)` : '';
      onToast?.(`Εισήχθησαν ${parsed.courses.length} μαθήματα από το αρχείο «${file.name}»${extraNote}.`);
    } catch {
      const msg = 'Δεν ήταν δυνατή η ανάγνωση του αρχείου. Δοκίμασε έγκυρο αρχείο .ics ή .csv.';
      setFormError(msg);
      onToast?.(msg);
    }
  };

  const renderInlineForm = heading => (
    <form onSubmit={saveForm} className="schedule-card schedule-form-card" aria-label={heading}>
      <div className="flex items-center justify-between gap-2">
        <strong className="text-[12px] text-[#174d38] dark:text-[#bfead0]">{heading}</strong>
        <button type="button" className="schedule-icon-btn" onClick={cancelForm} aria-label="Ακύρωση φόρμας">
          <X size={15} />
        </button>
      </div>

      <div className="mt-2.5 grid gap-2">
        <label className="grid gap-1 text-[11px] font-bold">
          <span>Τίτλος μαθήματος *</span>
          <input
            type="text"
            required
            maxLength={80}
            placeholder="π.χ. Βάσεις Δεδομένων"
            value={draft.title}
            onChange={e => setDraft(d => ({ ...d, title: e.target.value }))}
            className="schedule-input"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-[11px] font-bold">
            <span>Ώρα έναρξης *</span>
            <input
              type="time"
              required
              step="300"
              value={draft.start}
              onChange={e => setDraft(d => ({ ...d, start: e.target.value }))}
              className="schedule-input"
            />
          </label>
          <label className="grid gap-1 text-[11px] font-bold">
            <span>Ώρα λήξης *</span>
            <input
              type="time"
              required
              step="300"
              value={draft.end}
              onChange={e => setDraft(d => ({ ...d, end: e.target.value }))}
              className="schedule-input"
            />
          </label>
        </div>

        <label className="grid gap-1 text-[11px] font-bold">
          <span>Αίθουσα / Αμφιθέατρο (προαιρετικό)</span>
          <input
            type="text"
            maxLength={60}
            placeholder="π.χ. Αμφ. Αντωνιάδου"
            value={draft.room}
            onChange={e => setDraft(d => ({ ...d, room: e.target.value }))}
            className="schedule-input"
          />
        </label>
      </div>

      {formError && (
        <p className="mt-2 rounded-xl bg-[#fdebe6] px-3 py-2 text-[11px] font-bold text-[#8c2f19] dark:bg-[#46241d] dark:text-[#ffc6b8]" role="alert">
          {formError}
        </p>
      )}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button type="button" className="chip min-h-[34px] py-1 text-[11px]" onClick={cancelForm}>
          Ακύρωση
        </button>
        <button type="submit" className="primary min-h-[34px] py-1 text-[11px]">
          <Check size={14} /> Αποθήκευση
        </button>
      </div>
    </form>
  );

  return (
    <details className="surface schedule" open>
      <summary className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={16} />
          <span>
            Το πρόγραμμά σου · {DAY_NAMES_EL[selectedDay]} ({campus.shortName})
          </span>
        </span>
        <span className="rounded-full bg-[#edf7ef] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0b7958] dark:bg-[#234334] dark:text-[#a8e6be]">
          {timeline.gaps.length > 0
            ? `${timeline.gaps.length} ${timeline.gaps.length === 1 ? 'κενό' : 'κενά'}`
            : `${timeline.activeCourses.length} μαθήματα`}
        </span>
      </summary>

      <div className="mt-3 space-y-3">
        {/* Επιλογέας Ημέρας Εβδομάδας */}
        <div className="schedule-day-strip" role="group" aria-label="Ημέρες προγράμματος">
          {DAY_SHORT_EL.map((shortLabel, idx) => (
            <button
              key={shortLabel}
              type="button"
              className="schedule-day-pill"
              aria-pressed={selectedDay === idx}
              onClick={() => {
                setSelectedDay(idx);
                setEditingId(null);
                setFormError('');
              }}
            >
              <span>{shortLabel}</span>
              <small>{countByDay[idx]}</small>
            </button>
          ))}
        </div>

        {/* Εργαλειοθήκη Προσθήκης & Εισαγωγής/Εξαγωγής (.ics / .csv) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="chip min-h-[34px] py-1 text-[11px]"
            onClick={openAddForm}
          >
            <Plus size={14} /> Προσθήκη μαθήματος
          </button>

          <button
            type="button"
            className="chip min-h-[34px] py-1 text-[11px]"
            onClick={() => fileInputRef.current?.click()}
            title="Εισαγωγή εβδομαδιαίου προγράμματος από αρχείο .ics (Google Calendar / e-class) ή .csv"
          >
            <Upload size={13} /> Εισαγωγή (.ics / .csv)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,.csv,text/calendar,text/csv"
            className="hidden"
            aria-label="Επιλογή αρχείου προγράμματος .ics ή .csv"
            onChange={handleFileImport}
          />

          <button
            type="button"
            className="schedule-subtle-btn"
            onClick={() =>
              triggerDownload(
                `unigap-schedule-${campus.id}.csv`,
                exportScheduleCsv(courses),
                'text/csv;charset=utf-8',
              )
            }
            title="Λήψη του τρέχοντος προγράμματος σε CSV (ανοίγει σε Excel / Σημειωματάριο)"
          >
            <Download size={12} /> CSV
          </button>

          <button
            type="button"
            className="schedule-subtle-btn"
            onClick={() =>
              triggerDownload(
                `unigap-schedule-${campus.id}.ics`,
                exportScheduleIcs(courses, campus.shortName),
                'text/calendar;charset=utf-8',
              )
            }
            title="Λήψη του τρέχοντος προγράμματος σε μορφή ημερολογίου .ics"
          >
            <Download size={12} /> ICS
          </button>

          <button
            type="button"
            className="schedule-subtle-btn ml-auto"
            onClick={() => {
              onResetSchedule();
              setEditingId(null);
              setFormError('');
            }}
            title="Επαναφορά προεπιλεγμένου προγράμματος σχολής"
          >
            <RotateCcw size={12} /> Επαναφορά
          </button>
        </div>

        {formError && editingId === null && (
          <p className="rounded-xl bg-[#fdebe6] px-3 py-2 text-[11px] font-bold text-[#8c2f19] dark:bg-[#46241d] dark:text-[#ffc6b8]" role="alert">
            {formError}
          </p>
        )}

        {editingId === 'new' && renderInlineForm(`Νέο μάθημα · ${DAY_NAMES_EL[selectedDay]}`)}

        {/* Κάρτες Χρονολογικής Ροής Ημέρας (κάθε στοιχείο σε δικό του πλαίσιο με border-radius) */}
        <div className="space-y-2.5" aria-live="polite">
          {timeline.items.map(item => {
            if (item.type === 'empty-day') {
              return (
                <div key={item.id} className="schedule-card schedule-status-card">
                  <strong className="text-[12px]">{item.label}</strong>
                  <p className="muted mt-1 text-[11px]">
                    Δεν βρίσκεσαι στη σχολή αυτή τη μέρα. Αν έχεις αναπλήρωση ή εργαστήριο, πάτησε «+ Προσθήκη μαθήματος» ή επέλεξε άλλη ημέρα πιο πάνω.
                  </p>
                </div>
              );
            }

            if (item.type === 'off-campus-before' || item.type === 'day-end') {
              return (
                <div key={item.id} className="schedule-card schedule-status-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[11px] text-[#355644] dark:text-[#c7e6d3]">{item.label}</strong>
                    <span className="text-[10px] font-semibold text-[#6f8879] dark:text-[#96b5a2]">
                      {item.type === 'off-campus-before' ? 'Πριν τη σχολή' : 'Τέλος ημέρας'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-[#6d8576] dark:text-[#99b5a3]">{item.detail}</p>
                </div>
              );
            }

            if (item.type === 'course') {
              const { course } = item;
              if (editingId === course.id) {
                return (
                  <React.Fragment key={course.id}>
                    {renderInlineForm(`Επεξεργασία · ${course.title}`)}
                  </React.Fragment>
                );
              }
              return (
                <div key={course.id} className="schedule-card schedule-course-card">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="schedule-time-badge">
                          {timeLabel(course.startMin)}–{timeLabel(course.endMin)}
                        </span>
                        <span className="text-[10px] font-bold text-[#668071] dark:text-[#9cb9a7]">
                          {item.durationMin}′ · Μάθημα
                        </span>
                      </div>
                      <h4 className="mt-1 text-[13px] font-extrabold text-[#183528] dark:text-[#edfff2]">
                        {course.title}
                      </h4>
                      {course.room && (
                        <p className="text-[11px] text-[#5c7667] dark:text-[#a6c3b1]">
                          📍 {course.room} · {campus.shortName}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="schedule-icon-btn"
                        onClick={() => openEditForm(course)}
                        aria-label={`Επεξεργασία ${course.title}`}
                        title="Επεξεργασία ώρας ή τίτλου"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="schedule-icon-btn"
                        onClick={() => handleToggleSkip(course)}
                        aria-label={`Δεν παρακολουθώ το ${course.title}`}
                        title="Δεν θα το παρακολουθήσω (μετατρέπει τον χρόνο σε κενό ή αργότερη προσέλευση)"
                      >
                        <EyeOff size={13} />
                      </button>
                      <button
                        type="button"
                        className="schedule-icon-btn danger"
                        onClick={() => handleDelete(course)}
                        aria-label={`Διαγραφή ${course.title}`}
                        title="Οριστική διαγραφή μαθήματος"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            if (item.type === 'gap') {
              const isSelectedGap =
                timing.day_of_week === item.day &&
                Math.abs(timing.startMinute - item.startMin) <= 30 &&
                gapMinutes === item.recommendedGapMin;

              return (
                <div key={item.id} className={`schedule-card schedule-gap-card ${isSelectedGap ? 'active-gap' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="schedule-time-badge gap-badge">
                          {timeLabel(item.startMin)}–{timeLabel(item.endMin)}
                        </span>
                        <span className="text-[11px] font-black text-[#0a7a58] dark:text-[#8fe6b5]">
                          Ελεύθερο κενό · {item.durationMin}′
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#285741] dark:text-[#c7ebd5]">
                        Ανάμεσα σε «{item.prevTitle}» και «{item.nextTitle}»
                        {item.durationMin > 180 ? ' (προτάσεις έως 180′)' : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        className={isSelectedGap ? 'chip min-h-[34px] py-1 text-[11px]' : 'primary min-h-[34px] py-1 text-[11px]'}
                        onClick={() => onSelectGap(item)}
                      >
                        <Sparkles size={13} />
                        {isSelectedGap ? 'Επιλεγμένο κενό' : `Χρήση κενού (${item.recommendedGapMin}′)`}
                      </button>
                      {isSelectedGap && (
                        <button
                          type="button"
                          className="primary min-h-[34px] py-1 text-[11px]"
                          onClick={onOpenPlans}
                        >
                          Δες πλάνα →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            if (item.type === 'short-break') {
              return (
                <div key={item.id} className="schedule-card schedule-status-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold">
                      {timeLabel(item.startMin)}–{timeLabel(item.endMin)} · Σύντομο διάλειμμα ({item.durationMin}′)
                    </span>
                    <span className="text-[10px] text-[#6d8576] dark:text-[#99b5a3]">
                      Χρειάζονται ≥ 30′ για έξοδο εκτός σχολής
                    </span>
                  </div>
                </div>
              );
            }

            return null;
          })}
        </div>

        {/* Μαθήματα σε παύση ("Δεν παρακολουθώ") ώστε να επανέρχονται με 1 κλικ */}
        {timeline.pausedCourses.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-extrabold text-[#5d7768] dark:text-[#9ebaa9]">
              Μαθήματα που δεν παρακολουθείς ({timeline.pausedCourses.length})
            </p>
            {timeline.pausedCourses.map(course => (
              <div key={course.id} className="schedule-card schedule-paused-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold line-through opacity-75">
                      {timeLabel(course.startMin)}–{timeLabel(course.endMin)} · {course.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="chip min-h-[30px] px-2.5 py-0.5 text-[10px]"
                      onClick={() => handleToggleSkip(course)}
                    >
                      <Eye size={12} /> Επαναφορά
                    </button>
                    <button
                      type="button"
                      className="schedule-icon-btn danger"
                      onClick={() => handleDelete(course)}
                      aria-label={`Οριστική διαγραφή ${course.title}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
