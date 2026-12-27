import React from 'react';
import { Share2, Sparkles, Wifi, VolumeX } from 'lucide-react';
import { crowdLabels, timeLabel } from '../mockData.js';
import { CrowdBadge } from './Predictions.jsx';

export function getPlanStopNames(plan) {
  if (Array.isArray(plan?.stops) && plan.stops.length > 0) {
    return [...new Set(plan.stops.map(s => s.name))];
  }
  if (Array.isArray(plan?.stopPlaces) && plan.stopPlaces.length > 0) {
    return [...new Set(plan.stopPlaces.map(p => p.name))];
  }
  return [plan?.title ?? 'Πλάνο'];
}

export function PlanActions({ plan, active, onAccept, onSkip, onMap, onFinish, onShare }) {
  return (
    <div className="plan-actions">
      {active ? (
        <>
          <button className="primary" onClick={() => onMap(plan)}>Δες στον Χάρτη</button>
          <button className="chip" onClick={() => onFinish('complete')}>Ολοκληρώθηκε</button>
          <button className="chip" onClick={() => onFinish('cancel')}>Ακύρωση</button>
        </>
      ) : (
        <>
          <button
            className="primary"
            disabled={plan.buffer < 0}
            onClick={() => onAccept(plan)}
            aria-label={`Αποδοχή ${plan.title}`}
          >
            Αποδοχή
          </button>
          <button className="chip" onClick={() => onSkip(plan.id)} aria-label={`Παράβλεψη ${plan.title}`}>
            Παράβλεψη
          </button>
        </>
      )}
      <button className="chip" onClick={() => onShare(plan)} aria-label={`Κοινοποίηση ${plan.title}`}>
        <Share2 size={14} /> Κοινοποίηση
      </button>
    </div>
  );
}

export default function PlanCard({ plan, rank, active, ...actions }) {
  const stops = Array.isArray(plan.stops) ? plan.stops : [];

  return (
    <article
      id={`plan-${plan.id}`}
      tabIndex={-1}
      className={`plan-card ${active ? 'selected-plan' : ''}`}
      aria-label={plan.title}
    >
      <div className={`plan-heading accent-${plan.accent}`}>
        <span className="plan-icon" aria-hidden="true">{plan.icon}</span>
        <div className="min-w-0">
          <span className="eyebrow">
            {active ? '✓ Επιλεγμένο πλάνο' : rank === 0 && plan.score >= 60 ? 'Κορυφαία επιλογή για σένα' : 'Πρόταση για το κενό σου'}
          </span>
          <h2>{plan.title}</h2>
        </div>
        <strong className="score" title={`Βαθμός ταιριάσματος με τις προτιμήσεις σου: ${plan.score}%`}>
          {plan.score}%<small>ταίριασμα</small>
        </strong>
      </div>

      <div className="plan-body">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="muted">{plan.tagline}</p>
          {plan.quiet && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#e8f6ee] px-1.5 py-0.5 text-[10px] font-bold text-[#146c4e] dark:bg-[#234736] dark:text-[#a6e7bd]">
              <VolumeX size={11} /> Ησυχία
            </span>
          )}
          {plan.hasWifi && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#e7f1fd] px-1.5 py-0.5 text-[10px] font-bold text-[#1f5c9e] dark:bg-[#233c58] dark:text-[#b2d4ff]">
              <Wifi size={11} /> Wi-Fi
            </span>
          )}
        </div>

        <p className="plan-meta">
          {plan.duration}′ συνολικά · {plan.price === 0 ? 'Δωρεάν' : `~${plan.price}€`} · έως {plan.walking}′ από τη σχολή
        </p>

        <div className="stop-list">
          {stops.map((stop, i) => (
            <div key={`${stop.place_id}-${i}`}>
              <span>{i + 1}. {stop.name} ({stop.stay_min}′)</span>
              <CrowdBadge level={stop.crowd_level} waitMinutes={stop.wait_minutes} showWait />
            </div>
          ))}
        </div>

        <p className="time-summary">
          {plan.travelMinutes}′ περπάτημα πήγαινε–έλα + {plan.waiting}′ εκτιμώμενη αναμονή + {plan.stay}′ παραμονή ={' '}
          <strong>{plan.duration}′ / {plan.gapMinutes}′</strong>
        </p>

        <p className={plan.buffer < 10 ? 'warning' : 'return-time'}>
          Επιστροφή: {timeLabel(plan.returnMinute)} ·{' '}
          {plan.buffer < 0
            ? `Οριακός χρόνος: υπέρβαση ${-plan.buffer}′`
            : `${plan.buffer}′ περιθώριο πριν το μάθημα`}
        </p>

        <PlanActions plan={plan} active={active} {...actions} />

        <details>
          <summary>Χρονοδιάγραμμα διαδρομής</summary>
          <ol className="timeline">
            {plan.timeline.map((t, i) => (
              <li key={i}>
                <time>{timeLabel(t.time)}</time>
                <span>{t.label}</span>
              </li>
            ))}
          </ol>
        </details>

        <details>
          <summary>Γιατί σου ταιριάζει;</summary>
          {(plan.userExplanation || plan.explanation) && (
            <p className="mt-1 flex items-start gap-1.5 rounded-xl bg-[#edf7ef] p-2.5 text-[11px] font-semibold leading-relaxed text-[#1c4b37] dark:bg-[#233f31] dark:text-[#cbeed7]">
              <Sparkles size={14} className="mt-0.5 shrink-0 text-[#08795a] dark:text-[#8be0b0]" />
              <span>{plan.userExplanation || plan.explanation}</span>
            </p>
          )}
          <ul className="score-factors mt-2">
            <li>
              <strong>Ταίριασμα</strong> Το προτιμούν φοιτητές με παρόμοιες συνήθειες & διαθέσιμο χρόνο (<b>{plan.score}%</b> συμβατότητα)
            </li>
            <li>
              <strong>Κίνηση</strong> Αναμένεται <b>{(crowdLabels[plan.maxCrowd] ?? plan.maxCrowd).toLowerCase()}</b> κίνηση ({plan.waiting === 0 ? 'χωρίς αναμονή' : `~${plan.waiting}′ αναμονή συνολικά`})
            </li>
            <li>
              <strong>Χρόνος</strong> Διαδρομή & παραμονή {plan.base_duration_min ?? (plan.travelMinutes + plan.stay)}′ · περισσεύουν <b>{plan.buffer}′</b> πριν το μάθημα
            </li>
            <li>
              <strong>Κόστος</strong> {plan.price === 0 ? 'Δωρεάν επιλογή (0€)' : `Περίπου ${plan.price}€, εντός του ορίου σου`}
              {plan.requires_food_from_home ? ' (με φαγητό από το σπίτι)' : ''}
            </li>
          </ul>
          {plan.waiting >= 8 && (
            <p className="warning">
              Αναμένεται αυξημένη κίνηση (~{plan.waiting}′ αναμονή) αυτή την ώρα — έλεγξε το περιθώριο επιστροφής.
            </p>
          )}
        </details>
      </div>
    </article>
  );
}
