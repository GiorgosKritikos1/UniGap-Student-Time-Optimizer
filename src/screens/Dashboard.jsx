import React from 'react';
import { student, timeLabel, getPlanPlaces } from '../mockData.js';
import PlanControls, { GapControls } from '../components/PlanControls.jsx';
import { PlanActions } from '../components/PlanCard.jsx';
import { Toggle } from '../components/UI.jsx';
export default function Dashboard({ controls, acceptedPlan, elapsed, reminder, onReminder, energy, onEnergy, onGenerate, ...actions }) {
  const { gapMinutes, onGap } = controls;
  return <div className="dashboard-v2">
    <div className="welcome"><p>Καλό μεσημέρι, {student.firstName} 👋</p><h1>Το κενό σου, στα μέτρα σου.</h1></div>
    {acceptedPlan && <section className="surface selected-plan active-summary"><span className="eyebrow">✓ Ενεργό πλάνο</span><h2>{acceptedPlan.title}</h2><p>{getPlanPlaces(acceptedPlan).map(p=>p.name).join(' → ')} · ~{acceptedPlan.price}€</p><p>Επιστροφή στη σχολή: {timeLabel(acceptedPlan.returnMinute)}</p><p className="countdown">Απομένουν {Math.max(0,Math.ceil(gapMinutes-elapsed))}′ έως {timeLabel(720+gapMinutes)}</p><p>Τεχνητή Νοημοσύνη · Αίθουσα Β1 · {timeLabel(720+gapMinutes)}<br/>Αναχώρηση από τον τελευταίο χώρο: {timeLabel(acceptedPlan.departure)}</p><div className="filter-row"><span>Υπενθύμιση επιστροφής<br/><small>10′ πριν την αναχώρηση · μέσα στην εφαρμογή</small></span><Toggle label="Υπενθύμιση επιστροφής" checked={reminder} onChange={onReminder}/></div><PlanActions plan={acceptedPlan} active {...actions}/></section>}
    <section className="hero-card gap-card"><div><span className="eyebrow">ΤΟ ΚΕΝΟ ΣΟΥ</span><p><strong>{gapMinutes}</strong> λεπτά <span>12:00–{timeLabel(720+gapMinutes)}</span></p></div><GapControls gapMinutes={gapMinutes} onGap={onGap}/></section>
    <div className="day-controls"><PlanControls {...controls}/><label className="energy-row">Επίπεδο ενέργειας <select aria-label="Επίπεδο ενέργειας" value={energy} onChange={e=>onEnergy(e.target.value)}><option value="low">Χαμηλό</option><option value="medium">Μέτριο</option><option value="high">Υψηλό</option></select></label><button className="primary generate" onClick={onGenerate}>Βρες πλάνο →</button></div>
    <details className="surface schedule"><summary>Το πρόγραμμά σου · ενδεικτική ημέρα</summary><ol className="timeline"><li><time>09:00–10:30</time><span>Αλγόριθμοι · Αίθουσα Α2</span></li><li><time>10:45–12:00</time><span>Βάσεις Δεδομένων · Αμφιθέατρο 3</span></li><li><time>12:00–{timeLabel(720+gapMinutes)}</time><span>Ελεύθερος χρόνος · {gapMinutes}′</span></li><li><time>{timeLabel(720+gapMinutes)}</time><span>Τεχνητή Νοημοσύνη · Αίθουσα Β1 (προσαρμοσμένο σενάριο)</span></li></ol></details>
    <p className="muted scenario-note">Προσομοίωση ημέρας: το ρολόι ξεκινά στις 12:00 όταν ανοίγεις την εφαρμογή. Οι αλλαγές εδώ αφορούν τη σημερινή δοκιμή.</p>
  </div>;
}
