import React, { useState } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, Clock3, GraduationCap, Zap } from 'lucide-react';
import { DAY_NAMES_EL, TIME_PRESETS, UNIVERSITIES, energyBandMeta } from '../api.js';
import { timeLabel } from '../mockData.js';
import PlanControls, { GapControls } from '../components/PlanControls.jsx';
import { PlanActions, getPlanStopNames } from '../components/PlanCard.jsx';
import { Toggle } from '../components/UI.jsx';

function greetingForHour(hour) {
  if (hour < 12) return 'Καλημέρα';
  if (hour < 18) return 'Καλό μεσημέρι';
  return 'Καλό απόγευμα';
}

export default function Dashboard({
  controls,
  university,
  onUniversity,
  timeSim,
  timing,
  onTimePreset,
  onTimeCustom,
  acceptedPlan,
  elapsed,
  reminder,
  onReminder,
  energyPercent = 65,
  onEnergyChange,
  onGenerate,
  recommendationsCount = 0,
  loadingPlans = false,
  ...actions
}) {
  const { gapMinutes, onGap } = controls;
  const [customTimeOpen, setCustomTimeOpen] = useState(false);
  const activeCampus = UNIVERSITIES.find(u => u.id === university) ?? UNIVERSITIES[0];
  const startMinute = timing.startMinute;
  const displayClock = `${String(timing.displayHour).padStart(2, '0')}:${String(timing.displayMinute).padStart(2, '0')}`;
  const energyMeta = energyBandMeta(energyPercent);
  const showCustomControls = customTimeOpen || timing.mode === 'custom';

  return (
    <div className="dashboard-v2">
      <div className="welcome">
        <p>{greetingForHour(timing.displayHour)} 👋 · {activeCampus.name}</p>
        <h1>Το κενό σου, στα μέτρα σου.</h1>
      </div>

      {/* Επιλογέας Πανεπιστημίου & Ζωντανή Ώρα / Πτυσσόμενη Προσομοίωση Ώρας */}
      <section className="surface campus-time-panel" aria-label="Πανεπιστήμιο και ώρα πρόβλεψης">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="eyebrow flex items-center gap-1 text-[#08795a] dark:text-[#8be0b0]">
              <GraduationCap size={14} /> ΠΑΝΕΠΙΣΤΗΜΙΟ
            </span>
            <span className="text-[11px] font-semibold text-[#526c5d] dark:text-[#b0c9b9]">{activeCampus.area}</span>
          </div>
          <div className="campus-selector mt-2" role="group" aria-label="Επιλογή πανεπιστημίου">
            {UNIVERSITIES.map(u => (
              <button
                key={u.id}
                type="button"
                className="chip"
                aria-pressed={university === u.id}
                onClick={() => onUniversity(u.id)}
              >
                {u.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3.5 border-t border-[#d9e7dd] pt-3 dark:border-[#3b5747]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="eyebrow flex items-center gap-1 text-[#08795a] dark:text-[#8be0b0]">
              <Clock3 size={14} /> ΠΟΤΕ ΕΙΝΑΙ ΤΟ ΚΕΝΟ ΣΟΥ;
            </span>
            <span className="rounded-full bg-[#edf7ef] px-2.5 py-0.5 text-[11px] font-bold text-[#19533c] dark:bg-[#244233] dark:text-[#bce8ca]">
              {DAY_NAMES_EL[timing.day_of_week]} {displayClock}
              {timing.is_exam_period ? ' · Εξεταστική' : ''}
            </span>
          </div>

          <div className="preset-grid mt-2" role="group" aria-label="Πότε είναι το κενό σου">
            {TIME_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                className="chip text-[11px]"
                aria-pressed={timing.mode === preset.id}
                onClick={() => onTimePreset(preset.id)}
                title={preset.description}
              >
                <span aria-hidden="true">{preset.icon}</span> {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              className="time-custom-toggle"
              aria-expanded={showCustomControls}
              onClick={() => setCustomTimeOpen(open => !open)}
            >
              <CalendarClock size={14} />
              <span>
                {timing.mode === 'custom'
                  ? `Άλλη μέρα & ώρα (${DAY_NAMES_EL[timing.day_of_week]} ${displayClock})`
                  : 'Επιλογή άλλης μέρας & ώρας'}
              </span>
              {showCustomControls ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {showCustomControls && (
            <div className="mt-2.5 space-y-3 rounded-2xl border border-[#d9e7dd] bg-[#f6fbf7] p-3 dark:border-[#365443] dark:bg-[#162a20]">
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <label className="grid gap-1 font-semibold">
                  <span>Ημέρα</span>
                  <select
                    aria-label="Ημέρα εβδομάδας"
                    value={timing.day_of_week}
                    onChange={e => onTimeCustom({ day_of_week: Number(e.target.value) })}
                  >
                    {DAY_NAMES_EL.map((d, idx) => (
                      <option key={d} value={idx}>{d}</option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 font-semibold">
                  <span>Ώρα έναρξης κενού</span>
                  <select
                    aria-label="Ώρα ημέρας"
                    value={timing.hour_of_day}
                    onChange={e => onTimeCustom({ hour_of_day: Number(e.target.value), minute: 0 })}
                  >
                    {Array.from({ length: 14 }, (_, i) => i + 8).map(h => (
                      <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="filter-row py-1">
                <span>
                  Περίοδος εξεταστικής
                  <br />
                  <small>Υπολογίζει την αυξημένη κίνηση σε βιβλιοθήκες & αναγνωστήρια</small>
                </span>
                <Toggle
                  label="Περίοδος εξεταστικής"
                  checked={Boolean(timing.is_exam_period)}
                  onChange={checked => onTimeCustom({ is_exam_period: checked ? 1 : 0 }, timeSim.mode === 'live')}
                />
              </div>
            </div>
          )}

          {timing.clampedLiveHour && (
            <p className="muted mt-2">
              Η τρέχουσα ώρα ({displayClock}) είναι εκτός ωραρίου μαθημάτων (08:00–21:59), οπότε η εκτίμηση κίνησης υπολογίζεται στην πλησιέστερη ώρα λειτουργίας ({String(timing.hour_of_day).padStart(2, '0')}:00).
            </p>
          )}
        </div>
      </section>

      {acceptedPlan && (
        <section className="surface selected-plan active-summary">
          <span className="eyebrow">✓ Ενεργό πλάνο · {activeCampus.shortName}</span>
          <h2>{acceptedPlan.title}</h2>
          <p>
            {getPlanStopNames(acceptedPlan).join(' → ')} ·{' '}
            {acceptedPlan.price === 0 ? 'Δωρεάν' : `~${acceptedPlan.price}€`}
          </p>
          <p>Επιστροφή στη σχολή: {timeLabel(acceptedPlan.returnMinute)}</p>
          <p className="countdown">
            Απομένουν {Math.max(0, Math.ceil(gapMinutes - elapsed))}′ έως{' '}
            {timeLabel((acceptedPlan.startMinute ?? startMinute) + gapMinutes)}
          </p>
          <p>
            Επόμενο μάθημα · {activeCampus.shortName} ·{' '}
            {timeLabel((acceptedPlan.startMinute ?? startMinute) + gapMinutes)}
            <br />
            Αναχώρηση από τον τελευταίο χώρο: {timeLabel(acceptedPlan.departure)}
          </p>
          <div className="filter-row">
            <span>
              Υπενθύμιση επιστροφής
              <br />
              <small>10′ πριν την αναχώρηση · μέσα στην εφαρμογή</small>
            </span>
            <Toggle label="Υπενθύμιση επιστροφής" checked={reminder} onChange={onReminder} />
          </div>
          <PlanActions plan={acceptedPlan} active {...actions} />
        </section>
      )}

      <section className="hero-card gap-card">
        <div>
          <span className="eyebrow">ΤΟ ΚΕΝΟ ΣΟΥ · {activeCampus.shortName}</span>
          <p>
            <strong>{gapMinutes}</strong> λεπτά{' '}
            <span>{timeLabel(startMinute)}–{timeLabel(startMinute + gapMinutes)}</span>
          </p>
        </div>
        <GapControls gapMinutes={gapMinutes} onGap={onGap} />
      </section>

      <div className="day-controls space-y-3">
        <PlanControls {...controls} startMinute={startMinute} />

        <section className="controls-panel energy-panel" aria-label="Επίπεδο ενέργειας">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="energy-slider" className="inline-flex items-center gap-1.5 text-[12px] font-extrabold">
              <Zap size={14} style={{ color: energyMeta.color }} />
              <span>Πόση ενέργεια έχεις τώρα;</span>
            </label>
            <span
              className="energy-pill"
              style={{
                backgroundColor: energyMeta.color,
              }}
            >
              {energyMeta.percent}% · {energyMeta.label}
            </span>
          </div>

          <input
            id="energy-slider"
            type="range"
            min="0"
            max="100"
            step="1"
            value={energyMeta.percent}
            aria-label="Ποσοστό ενέργειας"
            aria-valuetext={`${energyMeta.percent}% — ${energyMeta.label} ενέργεια`}
            onChange={e => onEnergyChange(Number(e.target.value))}
            className="energy-slider"
            style={{
              '--energy-pct': `${energyMeta.percent}%`,
              '--energy-color': energyMeta.color,
              '--energy-start': energyMeta.startColor,
            }}
          />

          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#6a8173] dark:text-[#9cb7a6]">
            <span>0% Χαμηλή</span>
            <span className="truncate text-center font-bold text-[#2f4d3d] dark:text-[#d5efe0]">{energyMeta.hint}</span>
            <span>100% Υψηλή</span>
          </div>
        </section>

        <button className="primary generate" onClick={onGenerate}>
          {loadingPlans
            ? 'Αναζήτηση ιδανικών πλάνων...'
            : `Βρες πλάνο (${recommendationsCount} διαθέσιμα) →`}
        </button>
      </div>

      <details className="surface schedule">
        <summary>Το πρόγραμμά σου · {DAY_NAMES_EL[timing.day_of_week]} ({activeCampus.shortName})</summary>
        <ol className="timeline">
          <li>
            <time>{timeLabel(Math.max(480, startMinute - 120))}–{timeLabel(startMinute)}</time>
            <span>Προηγούμενη διάλεξη · {activeCampus.shortName}</span>
          </li>
          <li>
            <time>{timeLabel(startMinute)}–{timeLabel(startMinute + gapMinutes)}</time>
            <span>Ελεύθερο κενό · {gapMinutes}′ για αξιοποίηση</span>
          </li>
          <li>
            <time>{timeLabel(startMinute + gapMinutes)}</time>
            <span>Επόμενο μάθημα · επιστροφή στο {activeCampus.shortName}</span>
          </li>
        </ol>
      </details>

      <p className="muted scenario-note">
        Οι προτάσεις προσαρμόζονται αυτόματα στη σχολή σου ({activeCampus.shortName}), στον διαθέσιμο χρόνο, στην εκτιμώμενη κίνηση της ώρας και στις προτιμήσεις σου.
      </p>
    </div>
  );
}
