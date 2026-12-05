import React from 'react';
import { Share2 } from 'lucide-react';
import { getPlanPlaces, timeLabel } from '../mockData.js';
import { CrowdBadge } from './Predictions.jsx';
export function PlanActions({ plan, active, onAccept, onSkip, onMap, onFinish, onShare }) {
  return <div className="plan-actions">
    {active ? <><button className="primary" onClick={() => onMap(plan)}>Δες στον Χάρτη</button><button className="chip" onClick={() => onFinish('complete')}>Ολοκληρώθηκε</button><button className="chip" onClick={() => onFinish('cancel')}>Ακύρωση</button></> : <><button className="primary" disabled={plan.buffer < 0} onClick={() => onAccept(plan)} aria-label={`Αποδοχή ${plan.title}`}>Αποδοχή</button><button className="chip" onClick={() => onSkip(plan.id)} aria-label={`Παράβλεψη ${plan.title}`}>Παράβλεψη</button></>}
    <button className="chip" onClick={() => onShare(plan)} aria-label={`Κοινοποίηση ${plan.title}`}><Share2 size={14}/> Κοινοποίηση</button>
  </div>;
}
export default function PlanCard({ plan, rank, active, ...actions }) {
  return <article id={`plan-${plan.id}`} tabIndex={-1} className={`plan-card ${active ? 'selected-plan' : ''}`} aria-label={plan.title}>
    <div className={`plan-heading accent-${plan.accent}`}><span className="plan-icon" aria-hidden="true">{plan.icon}</span><div><span className="eyebrow">{active ? '✓ Επιλεγμένο πλάνο' : rank === 0 && plan.score >= 60 ? 'Κορυφαία επιλογή' : 'Πρόταση για σένα'}</span><h2>{plan.title}</h2></div><strong className="score">{plan.score}%<small>ταίριασμα</small></strong></div>
    <div className="plan-body"><p className="muted">{plan.tagline}</p>
      <p className="plan-meta">{plan.duration}′ συνολικά · {plan.price === 0 ? 'Δωρεάν' : `~${plan.price}€`} · έως {plan.walking}′ από τη σχολή</p>
      <div className="stop-list">{getPlanPlaces(plan).map((p,i) => <div key={p.id}><span>{i+1}. {p.name}</span><CrowdBadge placeId={p.id}/></div>)}</div>
      <p className="time-summary">{plan.travelMinutes}′ περπάτημα πήγαινε–έλα + {plan.waiting}′ αναμονή + {plan.stay}′ παραμονή = <strong>{plan.duration}′ / {plan.gapMinutes}′</strong></p>
      <p className={plan.buffer < 10 ? 'warning' : 'return-time'}>Επιστροφή: {timeLabel(plan.returnMinute)} · {plan.buffer < 0 ? `Οριακός χρόνος: υπέρβαση ${-plan.buffer}′` : `${plan.buffer}′ περιθώριο πριν το μάθημα`}</p>
      <PlanActions plan={plan} active={active} {...actions}/>
      <details><summary>Χρονοδιάγραμμα διαδρομής</summary><ol className="timeline">{plan.timeline.map((t,i) => <li key={i}><time>{timeLabel(t.time)}</time><span>{t.label}</span></li>)}</ol></details>
      <details><summary>Γιατί σου ταιριάζει;</summary><p className="muted">Ενδεικτική βαθμολογία κανόνων, όχι πρόβλεψη τεχνητής νοημοσύνης.</p><ul className="score-factors">{plan.factors.map((f,i) => <li key={i}><strong>{f.points > 0 ? '+' : ''}{f.points}</strong> {f.text}</li>)}</ul>{plan.waiting > 0 && <p className="warning">Εκτιμώμενη αναμονή {plan.waiting}′ — προτίμησε εναλλακτικό χώρο με χαμηλό συνωστισμό.</p>}</details>
    </div>
  </article>;
}
