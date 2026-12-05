import React, { useEffect, useState } from 'react';
import { places, moods, getPlanPlaces } from '../mockData.js';
import { CrowdDetails } from '../components/Predictions.jsx';
export default function MapView({ maxWalking, plan, acceptedPlan, recommendations, onAccept }) {
  const [category, setCategory] = useState('all');
  const [selectedId, setSelectedId] = useState(plan ? getPlanPlaces(plan)[0].id : 'library');
  useEffect(()=>{ setSelectedId(plan ? getPlanPlaces(plan)[0].id : 'library'); setCategory('all'); },[plan?.id]);
  const stops = plan ? getPlanPlaces(plan) : [];
  const visible = places.filter(p=>stops.some(s=>s.id===p.id) || ((category==='all'||p.category===category)&&p.walking<=maxWalking));
  const selected = visible.find(p=>p.id===selectedId) ?? visible[0];
  const points = [{x:46,y:47}, ...stops, {x:46,y:47}];
  const route = points.map(p=>`${p.x*3.8},${p.y*3.4}`).join(' ');
  const including = selected ? recommendations.filter(p=>p.activities.some(a=>a.placeId===selected.id)) : [];
  return <div className="map-screen space-y-4">
    {plan && <section className="surface route-summary"><span className="eyebrow">{acceptedPlan?.id===plan.id ? 'Ενεργή διαδρομή' : 'Προεπισκόπηση διαδρομής'}</span><h2>{plan.title}</h2><p>Σχολή → {stops.map((p,i)=>`${i+1}. ${p.name}`).join(' → ')} → Σχολή</p><p>{plan.travelMinutes}′ συνολικό περπάτημα · σκέλη: {plan.legs.join('′ + ')}′</p></section>}
    <div className="flex flex-wrap gap-2">{[{id:'all',label:'Όλα'},...moods].map(m=><button className="chip" key={m.id} aria-pressed={category===m.id} onClick={()=>setCategory(m.id)}>{m.label}</button>)}</div>
    <section className="schematic-map" aria-label="Σχηματικός χάρτης περιοχής, όχι πραγματική τοποθεσία">
      <svg viewBox="0 0 380 340" preserveAspectRatio="none" aria-hidden="true"><rect width="380" height="340" fill="currentColor" className="text-[#eaf2e7] dark:text-[#263f33]" />
        <path d="M0 20 95 0 165 44 290 0 380 60V140L275 100 215 180 90 145 0 170Z" fill="#d8e9d6" className="dark:fill-[#335541]" />
        <path d="M0 285 90 235 170 265 235 225 380 270V340H0Z" fill="#d5e9d4" className="dark:fill-[#315340]" />
        <path d="M0 116C90 105 150 120 215 95S345 103 400 75M0 235C95 230 170 210 245 216S340 225 410 205" stroke="#fff" strokeWidth="20" fill="none" className="dark:stroke-[#4e6857]" />
        <path d="M95 -20 113 360M280 -20 250 360M-20 310 395 16" stroke="#fff" strokeWidth="17" fill="none" className="dark:stroke-[#4e6857]" />
        <path d="M0 116C90 105 150 120 215 95S345 103 400 75M0 235C95 230 170 210 245 216S340 225 410 205M95 -20 113 360M280 -20 250 360M-20 310 395 16" stroke="#d0d9cb" strokeDasharray="4 7" strokeWidth="1" fill="none" className="dark:stroke-[#6b8671]"/>
        <g fill="#c8debe" className="dark:fill-[#3d6248]"><rect x="5" y="18" width="65" height="54" rx="9"/><rect x="142" y="9" width="44" height="39" rx="7"/><rect x="309" y="133" width="45" height="52" rx="7"/><rect x="120" y="280" width="63" height="43" rx="8"/></g>
        <g fontSize="9" fontWeight="700" fill="#92a98e" className="dark:fill-[#92b19a]"><text x="13" y="87">ΣΧΟΛΗ</text><text x="287" y="323">ΠΡΑΣΙΝΟ</text><text x="145" y="175">ΠΕΖΟΔΡΟΜΟΣ</text></g>

        {plan && <polyline data-testid="plan-route" points={route} fill="none" stroke="var(--route)" strokeWidth="4" strokeDasharray="8 5" strokeLinejoin="round"/>}
      </svg>
      <div className="campus-marker" style={{left:'46%',top:'47%'}}>Σχολή</div>
      {visible.map(p=>{const index=stops.findIndex(s=>s.id===p.id); return <button key={p.id} className={`map-marker ${selected?.id===p.id?'chosen':''} ${index>=0?'on-route':''} ${plan&&index<0?'off-route':''}`} style={{left:`${p.x}%`,top:`${p.y}%`}} aria-label={`Επιλογή ${p.name}`} aria-pressed={selected?.id===p.id} onClick={()=>setSelectedId(p.id)}>{index>=0?<strong>{index+1}</strong>:p.emoji}</button>;})}
    </section><p className="muted">Σχηματική διαδρομή και ενδεικτικοί χρόνοι — χωρίς πραγματικό εντοπισμό θέσης.</p>
    {selected && <section className="surface place-details" aria-live="polite"><h2>{selected.emoji} {selected.name}</h2><p>{selected.description}</p><p>{selected.address} · Ωράριο: {selected.hours}</p><p>Τιμές: {selected.priceRange} · {selected.walking}′ από τη σχολή · ★ {selected.rating} (ενδεικτικά)</p><CrowdDetails placeId={selected.id}/>
      <p className="muted mt-2">Οι χώροι είναι φανταστικοί. Ο σύνδεσμος ανοίγει αναζήτηση διαδρομής στο Google Maps και χρειάζεται επιβεβαίωση πραγματικού προορισμού.</p>
      <a className="text-action inline-block my-3" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.name+' Αθήνα')}&travelmode=walking`}>Άνοιγμα διαδρομής σε Χάρτες ↗</a>
      <h3>Πλάνα που περιλαμβάνουν τον χώρο</h3>{including.length ? including.map(p=><div key={p.id} className="map-plan-option"><span>{p.title} · {p.duration}′ · {p.price}€</span><button className="chip" disabled={p.buffer<0||acceptedPlan?.id===p.id} onClick={()=>onAccept(p)}>{acceptedPlan?.id===p.id?'Ενεργό':'Επιλογή πλάνου'}</button></div>) : <p className="muted">Δεν υπάρχει διαθέσιμο πλάνο με τα τρέχοντα φίλτρα. Άλλαξέ τα στην καρτέλα Πλάνα.</p>}
    </section>}
    <section><h2 className="section-heading">Σημεία κοντά σου</h2><div className="place-grid">{visible.map(p=><button className="surface place-button" key={p.id} aria-pressed={selected?.id===p.id} onClick={()=>{setSelectedId(p.id); document.querySelector('.place-details')?.scrollIntoView({block:'start'});}}><strong>{p.emoji} {p.name}</strong><span>{p.categoryLabel} · {p.walking}′ · {p.priceRange}</span></button>)}</div>{!visible.length&&<p>Δεν υπάρχουν σημεία με αυτά τα φίλτρα.</p>}</section>
  </div>;
}
