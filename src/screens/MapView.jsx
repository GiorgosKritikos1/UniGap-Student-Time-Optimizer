import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DomEvent, divIcon } from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import streetsUrl from '../streets.json?url';
import { LocateFixed, Navigation } from 'lucide-react';
import { UNIVERSITIES } from '../api.js';
import { moods, timeLabel } from '../mockData.js';
import { DAY_SHORT_EL } from '../schedule.js';
import { campusRoute, point } from '../route.js';
import { CrowdDetails } from '../components/Predictions.jsx';

const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Load the local OSM extract only if the tile service fails.
function LocalStreets({ university }) {
  const [lines, setLines] = useState(null);
  const map = useMap();
  useEffect(() => {
    map.attributionControl.addAttribution(attribution);
    const controller = new AbortController();
    fetch(streetsUrl, { signal: controller.signal })
      .then(res => res.json())
      .then(data => setLines(data.roads[university]))
      .catch(() => { /* Keep pins, route and attribution if the local file is unavailable. */ });
    return () => {
      controller.abort();
      map.attributionControl?.removeAttribution(attribution);
    };
  }, [map, university]);
  if (!lines) return null;
  return <>
    <Polyline pane="tilePane" positions={lines.local} interactive={false}
      pathOptions={{ className: 'local-street', color: '#fff', weight: 3, opacity: 1 }} />
    <Polyline pane="tilePane" positions={lines.main} interactive={false}
      pathOptions={{ className: 'main-street', color: '#f5cb83', weight: 5, opacity: 1 }} />
  </>;
}

function MapFrame({ points, selected }) {
  const map = useMap();
  const fit = () => map.fitBounds(points, { padding: [44, 50], maxZoom: 17, animate: false });
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  useEffect(() => { fit(); }, [map, points]);
  useEffect(() => {
    if (selected) map.panInside(point(selected), { padding: [35, 55], animate: false });
  }, [map, selected]);
  return (
    <button className="map-reset" aria-label="Επαναφορά προβολής χάρτη"
      onClick={fit} title="Επαναφορά προβολής"><LocateFixed size={19} /></button>
  );
}

function Pin({ place, label, index, active, dimmed = false, onSelect }) {
  const marker = useRef(null);
  const campus = !onSelect;
  const icon = useMemo(() => {
    const text = document.createElement('span');
    text.textContent = campus ? '🎓' : index >= 0 ? String(index + 1) : place.emoji;
    return divIcon({
      html: text, iconSize: [34, 34],
      className:
        'ug-pin' +
        (campus ? ' university' : index >= 0 ? ' stop' : dimmed ? ' off-route' : '') +
        (active ? ' chosen' : ''),
    });
  }, [campus, index, active, dimmed, place.emoji]);
  useEffect(() => {
    const element = marker.current.getElement();
    element.setAttribute('aria-label', label);
    if (campus) return;
    element.setAttribute('aria-pressed', String(active));
    // Leaflet's map focus handler can scroll the page between mouse down and up.
    DomEvent.on(element, 'mousedown', DomEvent.stopPropagation);
    return () => DomEvent.off(element, 'mousedown', DomEvent.stopPropagation);
  }, [active, label, campus, icon]);
  return (
    <Marker ref={marker} position={point(place)} icon={icon} title={label}
      keyboard={!campus} zIndexOffset={active ? 3000 : index >= 0 ? 2000 : campus ? 1000 : 0}
      eventHandlers={campus ? {} : { click: onSelect, keydown: e => {
        if (['Enter', ' '].includes(e.originalEvent.key)) {
          e.originalEvent.preventDefault();
          onSelect();
        }
      } }}>
      <Tooltip key={String(active)} permanent={active} direction="top" offset={[0, -16]}>{place.name}</Tooltip>
    </Marker>
  );
}

export default function MapView({
  university,
  campus,
  places,
  maxWalking,
  plan,
  acceptedPlan,
  savedPlanItems = [],
  recommendations,
  onAccept,
  onOpenPlan,
  onSelectSavedPlan,
  onClear,
  onShowActive,
}) {
  // Προεπιλογή πάντα 'all' ώστε να φαίνονται όλα τα κοντινά σημεία γύρω από τη σχολή
  const [category, setCategory] = useState('all');
  const [selectedId, setSelectedId] = useState(plan?.stops?.[0]?.place_id ?? places[0]?.id);
  const [tilesFailed, setTilesFailed] = useState(false);
  const activeCampus = UNIVERSITIES.find(u => u.id === university);
  const route = useMemo(() => campusRoute(campus, places, plan), [campus, places, plan]);

  useEffect(() => {
    if (!plan && category === 'route') {
      setCategory('all');
    }
  }, [plan, category]);

  useEffect(() => {
    if (plan?.stops?.[0]?.place_id) {
      setSelectedId(plan.stops[0].place_id);
    }
  }, [plan]);

  const visible = useMemo(() => places.filter(p =>
    route?.stops.includes(p) || ((category === 'all' || p.category === category) && p.walking <= maxWalking)
  ), [places, category, maxWalking, route]);
  const points = useMemo(() => {
    if (!campus) return [];
    if (route && category === 'route') return route.points;
    return [point(campus), ...visible.map(point)];
  }, [campus, visible, route, category]);
  const selected = visible.find(p => p.id === selectedId) ?? visible[0];
  const including = selected ? recommendations.filter(p => p.stops.some(s => s.place_id === selected.id)) : [];
  const stop = plan?.stops.find(s => s.place_id === selected?.id);
  const active = Boolean(plan && plan === acceptedPlan);
  const details = useRef(null);

  const isItemSelected = item =>
    Boolean(
      plan &&
        (item.plan === plan ||
          (item.slotKey && plan.slotKey && item.slotKey === plan.slotKey) ||
          (plan.scheduledGapId && item.slotKey === `gap:${plan.scheduledGapId}`)),
    );

  return (
    <div className="map-screen space-y-4">
      {plan && (
        <section className="surface route-summary">
          <div className="flex items-center justify-between gap-2">
            <span className="eyebrow">{active ? 'Ενεργή διαδρομή' : 'Προεπισκόπηση διαδρομής'} · {activeCampus.shortName}</span>
            <button className="text-action" onClick={onClear}>Όλα τα σημεία</button>
          </div>
          <h2>{plan.title}</h2>
          <p>{activeCampus.shortName} → {plan.stops.map((s, i) => (i + 1) + '. ' + s.name).join(' → ')} → {activeCampus.shortName}</p>
          <p>{plan.travelMinutes}′ περπάτημα · {plan.legs.join('′ + ')}′ · Η γραμμή δείχνει τη σειρά των στάσεων.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {route && <a className="primary" target="_blank" rel="noopener noreferrer" href={route.url}>
              <Navigation size={15}/> Οδηγίες με τα πόδια στο Google Maps ↗
            </a>}
            {plan.chatContext && !active && <button className="chip" onClick={() => onOpenPlan(plan)}>Άνοιξε το πλάνο</button>}
          </div>
        </section>
      )}
      <div className="map-filters flex flex-wrap gap-2">
        {plan && <button className="chip" aria-pressed={category === 'route'}
          onClick={() => { setCategory('route'); setSelectedId(plan.stops[0].place_id); }}>Στάσεις</button>}
        {[{ id: 'all', label: 'Όλα' }, ...moods].map(m => (
          <button className="chip" key={m.id} aria-pressed={category === m.id}
            onClick={() => { setCategory(m.id); setSelectedId(m.id === 'all' ? route?.stops[0].id : places.find(p => p.category === m.id && p.walking <= maxWalking)?.id); }}>{m.label}</button>
        ))}
        {acceptedPlan && !active && <button className="chip" onClick={onShowActive}>Ενεργή διαδρομή</button>}
      </div>
      <div className="map-layout">
        <section aria-label={'Χάρτης σημείων ' + activeCampus.name}>
          {campus ? (
            <MapContainer className="campus-map" center={point(campus)} zoom={15} maxZoom={19} minZoom={12} scrollWheelZoom={false}>
              {tilesFailed ? <LocalStreets university={university} /> : (
                <TileLayer maxZoom={19} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution={attribution} eventHandlers={{ tileerror: () => setTilesFailed(true) }} />
              )}
              <MapFrame points={points} selected={selected}/>
              {route && <Polyline positions={route.points}
                pathOptions={{ className: 'plan-route', color: '#086948', weight: 5, dashArray: '9 7' }} />}
              <Pin place={campus} label={activeCampus.name}/>
              {visible.map(p => {
                const stopIndex = route?.stops.indexOf(p) ?? -1;
                return (
                  <Pin
                    key={p.id}
                    place={p}
                    label={'Επιλογή ' + p.name}
                    index={stopIndex}
                    dimmed={Boolean(route && stopIndex < 0)}
                    active={p === selected}
                    onSelect={() => setSelectedId(p.id)}
                  />
                );
              })}
            </MapContainer>
          ) : <p className="muted" role="status">Αναμονή για τα σημεία της σχολής…</p>}
          {tilesFailed && <p className="warning mt-2 text-xs" role="status">
            Ο πλήρης χάρτης δεν φορτώθηκε. Προβάλλονται τοπικά δεδομένα OpenStreetMap.{' '}
            <button className="text-action" onClick={() => setTilesFailed(false)}>Επανάληψη</button>
          </p>}
          <p className="muted mt-2">🎓 {activeCampus.shortName} · {category === 'route'
            ? 'Επίλεξε αριθμό για λεπτομέρειες στάσης.'
            : 'Έως ' + maxWalking + '′ με τα πόδια' + (plan ? ' (οι στάσεις του επιλεγμένου πλάνου αριθμούνται 1, 2…)' : '')}</p>

          {/* Σύντομη λίστα επιλεγμένων πλάνων του χρήστη ακριβώς κάτω από τον χάρτη */}
          <div className="surface map-saved-plans mt-3" aria-label="Τα επιλεγμένα πλάνα σου στον χάρτη">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow text-[#08795a] dark:text-[#8be0b0]">
                ΤΑ ΕΠΙΛΕΓΜΕΝΑ ΠΛΑΝΑ ΣΟΥ ({savedPlanItems.length})
              </span>
              {savedPlanItems.length > 0 && (
                <button
                  type="button"
                  className="compact-mini-btn subtle"
                  aria-pressed={!plan}
                  onClick={onClear}
                >
                  Μόνο σημεία
                </button>
              )}
            </div>

            {savedPlanItems.length > 0 ? (
              <ul className="map-saved-list">
                {savedPlanItems.map(item => {
                  const chosen = isItemSelected(item);
                  return (
                    <li key={item.slotKey}>
                      <button
                        type="button"
                        className={`map-saved-plan-btn ${chosen ? 'active' : ''}`}
                        aria-pressed={chosen}
                        onClick={() => {
                          if (chosen) {
                            onClear();
                          } else {
                            setCategory('all');
                            onSelectSavedPlan?.(item.plan);
                          }
                        }}
                      >
                        <span className={`weekly-day-tag ${item.isNow ? 'now-tag' : ''}`}>
                          {item.dayLabel}
                        </span>
                        <strong className="min-w-0 flex-1 truncate text-left text-[12px]">
                          {item.plan.title}
                        </strong>
                        <span className="shrink-0 text-[11px] font-bold opacity-80">
                          {item.metaLabel}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted mt-1.5 text-[11px]">
                Δεν έχεις επιλέξει ακόμα πλάνο. Επίλεξε πλάνο από τα Πλάνα ή το Πρόγραμμά σου για να βλέπεις εδώ τη διαδρομή του.
              </p>
            )}
          </div>
        </section>
        {selected && (
          <section ref={details} className="surface place-details" aria-live="polite">
            <span className="eyebrow">{selected.categoryLabel} · {selected.walking}′ από τη σχολή</span>
            <h2>{selected.emoji} {selected.name}</h2>
            <p>{selected.address} · {selected.straight_distance_m} μ. σε ευθεία</p>
            <p>{selected.hours} · {selected.priceRange}{selected.hasWifi && ' · Wi-Fi'}</p>
            {stop ? (
              <p className="muted">Εκτίμηση για το πλάνο · {stop.wait_minutes}′ αναμονή · {
                { low: 'Λίγος κόσμος', medium: 'Μέτρια κίνηση', high: 'Πολύς κόσμος' }[stop.crowd_level]
              }</p>
            ) : selected.crowd && <CrowdDetails place={selected} />}
            <div className="my-3 flex flex-wrap gap-3">
              <a className="text-action" target="_blank" rel="noopener noreferrer" href={selected.maps_url}>Άνοιγμα στο Google Maps ↗</a>
              <a className="text-action" target="_blank" rel="noopener noreferrer" href={selected.osm_url}>OpenStreetMap ↗</a>
            </div>
            <h3>Πλάνα με αυτό το σημείο</h3>
            {including.length ? including.map(p => (
              <div key={p.id} className="map-plan-option">
                <span>{p.title} · {p.duration}′ · {p.price === 0 ? 'Δωρεάν' : '~' + p.price + '€'} · {p.score}%</span>
                <button className="chip" disabled={p.buffer < 0 || acceptedPlan?.id === p.id} onClick={() => onAccept(p)}>
                  {acceptedPlan?.id === p.id ? 'Ενεργό' : 'Επιλογή πλάνου'}
                </button>
              </div>
            )) : <p className="muted">Δεν υπάρχουν άλλες προτάσεις με τα τρέχοντα φίλτρα.</p>}
          </section>
        )}
      </div>
      <section>
        <h2 className="section-heading">Σημεία κοντά στο {activeCampus.shortName} ({visible.length})</h2>
        <div className="place-grid">
          {visible.map(p => (
            <button className="surface place-button" key={p.id} aria-pressed={selected === p}
              onClick={() => { setSelectedId(p.id); details.current?.scrollIntoView({ block: 'nearest' }); }}>
              <strong>{p.emoji} {p.name}</strong>
              <span>{p.categoryLabel} · {p.walking}′ · {p.priceRange}</span>
            </button>
          ))}
        </div>
        {campus && !visible.length && <p>Δοκίμασε άλλη κατηγορία ή αύξησε το όριο περπατήματος στο Προφίλ.</p>}
      </section>
    </div>
  );
}
