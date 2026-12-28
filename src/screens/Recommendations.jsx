import React from 'react';
import { DAY_NAMES_EL, UNIVERSITIES } from '../api.js';
import { timeLabel } from '../mockData.js';
import PlanCard from '../components/PlanCard.jsx';
import PlanControls from '../components/PlanControls.jsx';
import { EmptyState, Toggle } from '../components/UI.jsx';

export default function Recommendations({
  recommendations,
  acceptedPlan,
  selectedGap = null,
  selectedGapCurrentPlan = null,
  onDetachGap,
  skippedIds,
  onReset,
  controls,
  university,
  timing,
  avoidCrowds,
  onAvoid,
  categoryOnly,
  onCategoryOnly,
  loading,
  backendOnline,
  onRetryBackend,
  ...actions
}) {
  const ordered =
    !selectedGap && acceptedPlan
      ? [acceptedPlan, ...recommendations.filter(p => p.id !== acceptedPlan.id)]
      : recommendations;

  const campus = UNIVERSITIES.find(u => u.id === university) ?? UNIVERSITIES[0];
  const displayClock = `${String(timing.displayHour).padStart(2, '0')}:${String(timing.displayMinute).padStart(2, '0')}`;

  return (
    <div className="space-y-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d9e7dd] bg-[#edf7ef] px-3.5 py-2 text-[11px] font-semibold text-[#1e4b37] dark:border-[#355644] dark:bg-[#1e382b] dark:text-[#c7ebd3]">
        <span>
          📍 <strong>{campus.shortName}</strong> · {DAY_NAMES_EL[timing.day_of_week]} {displayClock}
          {timing.is_exam_period ? ' · Εξεταστική' : ''}
        </span>
        <span>Ταξινόμηση: Καλύτερο ταίριασμα</span>
      </div>

      {selectedGap && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#8bd4ae] bg-[#e8f8ee] px-3.5 py-2 text-[11px] font-bold text-[#14533b] dark:border-[#3f7d5d] dark:bg-[#1b3d2d] dark:text-[#c8f0d8]">
          <span>
            📅 {selectedGapCurrentPlan ? 'Αλλαγή πλάνου για κενό:' : 'Επιλέγεις πλάνο για κενό προγράμματος:'}{' '}
            <strong>
              {DAY_NAMES_EL[selectedGap.day]} {timeLabel(selectedGap.startMin)}–{timeLabel(selectedGap.endMin)} ({selectedGap.durationMin}′)
            </strong>
            {selectedGapCurrentPlan ? ` · τρέχον: «${selectedGapCurrentPlan.title}»` : ''}
          </span>
          {onDetachGap && (
            <button type="button" className="text-action text-[11px]" onClick={onDetachGap}>
              Ακύρωση επιλογής κενού
            </button>
          )}
        </div>
      )}

      <PlanControls {...controls} startMinute={timing.startMinute} compact />

      {!categoryOnly && recommendations.length > 0 && !recommendations.some(p => p.mood === controls.mood) && (
        <p className="warning">
          Δεν βρέθηκε εφικτό πλάνο για αυτή τη διάθεση με τα τρέχοντα όρια. Παρακάτω εμφανίζονται οι πιο κοντινές εναλλακτικές προτάσεις για το κενό σου.
        </p>
      )}

      <div className="surface py-2">
        <div className="filter-row">
          <span>
            Αποφυγή συνωστισμού
            <br />
            <small>Κρατά μόνο μέρη που αναμένεται να είναι πιο άνετα αυτή την ώρα</small>
          </span>
          <Toggle label="Αποφυγή συνωστισμού" checked={avoidCrowds} onChange={onAvoid} />
        </div>
        <div className="filter-row border-t border-[#e5eee6] dark:border-[#304b3a]">
          <span>
            Μόνο η επιλεγμένη διάθεση
            <br />
            <small>Κρύβει εναλλακτικές κατηγορίες πλάνων</small>
          </span>
          <Toggle label="Μόνο η επιλεγμένη διάθεση" checked={categoryOnly} onChange={onCategoryOnly} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-heading">
          Πλάνα για σένα · {loading ? 'Ανανέωση...' : recommendations.length}
        </h2>
        {skippedIds.length > 0 && (
          <button className="text-action" onClick={onReset}>
            Επαναφορά παραλειφθέντων ({skippedIds.length})
          </button>
        )}
      </div>

      {!selectedGap && acceptedPlan && (
        <p className="muted">
          Το ενεργό πλάνο παραμένει καρφιτσωμένο, ακόμη και αν αλλάξεις σχολή, ώρα ή φίλτρα.
        </p>
      )}

      {!backendOnline && !ordered.length ? (
        <EmptyState
          title="Η υπηρεσία προτάσεων δεν είναι διαθέσιμη"
          description="Δεν ήταν δυνατή η φόρτωση των προτάσεων αυτή τη στιγμή. Έλεγξε τη σύνδεση και δοκίμασε ξανά."
          action="Δοκίμασε ξανά"
          onAction={onRetryBackend}
        />
      ) : ordered.length ? (
        <div className="plan-grid">
          {ordered.map((p, i) => (
            <PlanCard
              key={p.id}
              plan={p}
              rank={i}
              active={!selectedGap && p.id === acceptedPlan?.id}
              {...actions}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Δεν υπάρχει κατάλληλο πλάνο"
          description="Δοκίμασε μεγαλύτερο κενό, υψηλότερο όριο εξόδων, απενεργοποίηση αυστηρών φίλτρων ή μεγαλύτερο περπάτημα στο Προφίλ."
        />
      )}
    </div>
  );
}
