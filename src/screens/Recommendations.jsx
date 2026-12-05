import React from 'react';
import PlanCard from '../components/PlanCard.jsx';
import PlanControls from '../components/PlanControls.jsx';
import { EmptyState, Toggle } from '../components/UI.jsx';
export default function Recommendations({ recommendations, acceptedPlan, skippedIds, onReset, controls, avoidCrowds, onAvoid, ...actions }) {
  const ordered = acceptedPlan ? [acceptedPlan, ...recommendations.filter(p => p.id !== acceptedPlan.id)] : recommendations;
  return <div className="space-y-4 pb-4">
    <PlanControls {...controls} compact/>
    {recommendations.length > 0 && !recommendations.some(p=>p.mood===controls.mood) && <p className="warning">Δεν βρέθηκε πλάνο για αυτή τη διάθεση με τα τρέχοντα όρια. Παρακάτω εμφανίζονται εναλλακτικές δραστηριότητες.</p>}
    <div className="filter-row"><span>Αποφυγή υψηλού συνωστισμού</span><Toggle label="Αποφυγή υψηλού συνωστισμού" checked={avoidCrowds} onChange={onAvoid}/></div>
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="section-heading">Πλάνα για σένα · {recommendations.length}</h2>{skippedIds.length > 0 && <button className="text-action" onClick={onReset}>Επαναφορά παραλειφθέντων ({skippedIds.length})</button>}</div>
    {acceptedPlan && <p className="muted">Το ενεργό πλάνο παραμένει καρφιτσωμένο, ακόμη και αν αλλάξεις τα φίλτρα.</p>}
    {ordered.length ? <div className="plan-grid">{ordered.map((p,i) => <PlanCard key={p.id} plan={p} rank={i} active={p.id === acceptedPlan?.id} {...actions}/>)}</div> : <EmptyState title="Δεν υπάρχει κατάλληλο πλάνο" description="Δοκίμασε μεγαλύτερο κενό, διαφορετικό όριο εξόδων ή μεγαλύτερη απόσταση στο Προφίλ."/>}
  </div>;
}
