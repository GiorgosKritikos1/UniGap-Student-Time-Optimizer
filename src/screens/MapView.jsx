import React, { useEffect, useState } from 'react';
import { UNIVERSITIES } from '../api.js';
import { moods } from '../mockData.js';
import { CrowdDetails } from '../components/Predictions.jsx';

export default function MapView({
  university,
  places = [],
  campusPos = { x: 48, y: 48 },
  maxWalking,
  plan,
  acceptedPlan,
  recommendations,
  onAccept,
}) {
  const [category, setCategory] = useState('all');
  const planStopIds = plan?.stops?.map(s => s.place_id) ?? [];
  const [selectedId, setSelectedId] = useState(planStopIds[0] ?? places[0]?.id ?? null);

  useEffect(() => {
    const nextStops = plan?.stops?.map(s => s.place_id) ?? [];
    setSelectedId(nextStops[0] ?? places[0]?.id ?? null);
    setCategory('all');
  }, [plan?.id, university, places.length]);

  const placesById = Object.fromEntries(places.map(p => [p.id, p]));
  const stops = planStopIds.map(id => placesById[id]).filter(Boolean);
  const visible = places.filter(
    p =>
      stops.some(s => s.id === p.id) ||
      ((category === 'all' || p.category === category) && p.walking <= maxWalking),
  );
  const selected = visible.find(p => p.id === selectedId) ?? visible[0] ?? null;

  const points = [campusPos, ...stops, campusPos];
  const route = points.map(p => `${p.x * 3.8},${p.y * 3.4}`).join(' ');
  const including = selected
    ? recommendations.filter(p => p.stops?.some(s => s.place_id === selected.id))
    : [];
  const activeCampus = UNIVERSITIES.find(u => u.id === university) ?? UNIVERSITIES[0];

  return (
    <div className="map-screen space-y-4">
      {plan && (
        <section className="surface route-summary">
          <span className="eyebrow">
            {acceptedPlan?.id === plan.id ? 'Ενεργή διαδρομή' : 'Προεπισκόπηση διαδρομής'} · {activeCampus.shortName}
          </span>
          <h2>{plan.title}</h2>
          <p>
            {activeCampus.shortName} → {plan.stops.map((s, i) => `${i + 1}. ${s.name}`).join(' → ')} → {activeCampus.shortName}
          </p>
          <p>
            {plan.travelMinutes}′ συνολικό περπάτημα · σκέλη: {plan.legs.join('′ + ')}′
          </p>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        {[{ id: 'all', label: 'Όλα' }, ...moods].map(m => (
          <button
            className="chip"
            key={m.id}
            aria-pressed={category === m.id}
            onClick={() => setCategory(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <section className="schematic-map" aria-label={`Χάρτης σημείων ${activeCampus.name}`}>
        <svg viewBox="0 0 380 340" preserveAspectRatio="none" aria-hidden="true">
          <rect width="380" height="340" fill="currentColor" className="text-[#eaf2e7] dark:text-[#263f33]" />
          <path d="M0 20 95 0 165 44 290 0 380 60V140L275 100 215 180 90 145 0 170Z" fill="#d8e9d6" className="dark:fill-[#335541]" />
          <path d="M0 285 90 235 170 265 235 225 380 270V340H0Z" fill="#d5e9d4" className="dark:fill-[#315340]" />
          <path d="M0 116C90 105 150 120 215 95S345 103 400 75M0 235C95 230 170 210 245 216S340 225 410 205" stroke="#fff" strokeWidth="20" fill="none" className="dark:stroke-[#4e6857]" />
          <path d="M95 -20 113 360M280 -20 250 360M-20 310 395 16" stroke="#fff" strokeWidth="17" fill="none" className="dark:stroke-[#4e6857]" />
          {plan && stops.length > 0 && (
            <polyline
              data-testid="plan-route"
              points={route}
              fill="none"
              stroke="var(--route)"
              strokeWidth="4"
              strokeDasharray="8 5"
              strokeLinejoin="round"
            />
          )}
        </svg>
        <div className="campus-marker" style={{ left: `${campusPos.x}%`, top: `${campusPos.y}%` }}>
          {activeCampus.shortName}
        </div>
        {visible.map(p => {
          const index = stops.findIndex(s => s.id === p.id);
          return (
            <button
              key={p.id}
              className={`map-marker ${selected?.id === p.id ? 'chosen' : ''} ${index >= 0 ? 'on-route' : ''} ${plan && index < 0 ? 'off-route' : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-label={`Επιλογή ${p.name}`}
              aria-pressed={selected?.id === p.id}
              onClick={() => setSelectedId(p.id)}
            >
              {index >= 0 ? <strong>{index + 1}</strong> : p.emoji}
            </button>
          );
        })}
      </section>

      <p className="muted">
        Πραγματικά σημεία OpenStreetMap γύρω από το {activeCampus.shortName} (ο διαδραστικός χάρτης Leaflet ενσωματώνεται στο Βήμα 6).
      </p>

      {selected && (
        <section className="surface place-details" aria-live="polite">
          <h2>{selected.emoji} {selected.name}</h2>
          <p>{selected.description}</p>
          <p>{selected.address} · Ωράριο: {selected.hours}</p>
          <p>Εκτίμηση κόστους: {selected.priceRange} · {selected.walking}′ περπάτημα από {activeCampus.shortName}</p>
          <CrowdDetails place={selected} />
          <div className="my-3 flex flex-wrap gap-3">
            <a className="text-action" target="_blank" rel="noopener noreferrer" href={selected.maps_url}>
              Άνοιγμα στο Google Maps ↗
            </a>
            {selected.osm_url && (
              <a className="text-action" target="_blank" rel="noopener noreferrer" href={selected.osm_url}>
                Σελίδα OpenStreetMap ↗
              </a>
            )}
          </div>
          <h3>Πλάνα που περιλαμβάνουν τον χώρο</h3>
          {including.length ? (
            including.map(p => (
              <div key={p.id} className="map-plan-option">
                <span>{p.title} · {p.duration}′ · {p.price === 0 ? 'Δωρεάν' : `~${p.price}€`} · {p.score}%</span>
                <button
                  className="chip"
                  disabled={p.buffer < 0 || acceptedPlan?.id === p.id}
                  onClick={() => onAccept(p)}
                >
                  {acceptedPlan?.id === p.id ? 'Ενεργό' : 'Επιλογή πλάνου'}
                </button>
              </div>
            ))
          ) : (
            <p className="muted">
              Δεν υπάρχει διαθέσιμο πλάνο με τα τρέχοντα φίλτρα. Άλλαξέ τα στην καρτέλα Πλάνα.
            </p>
          )}
        </section>
      )}

      <section>
        <h2 className="section-heading">Σημεία κοντά στο {activeCampus.shortName} ({visible.length})</h2>
        <div className="place-grid">
          {visible.map(p => (
            <button
              className="surface place-button"
              key={p.id}
              aria-pressed={selected?.id === p.id}
              onClick={() => {
                setSelectedId(p.id);
                document.querySelector('.place-details')?.scrollIntoView({ block: 'start' });
              }}
            >
              <strong>{p.emoji} {p.name}</strong>
              <span>{p.categoryLabel} · {p.walking}′ · {p.priceRange}</span>
            </button>
          ))}
        </div>
        {!visible.length && <p>Δεν υπάρχουν σημεία με αυτά τα φίλτρα απόστασης/κατηγορίας.</p>}
      </section>
    </div>
  );
}
