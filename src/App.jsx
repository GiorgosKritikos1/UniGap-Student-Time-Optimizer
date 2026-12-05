import React, { useEffect, useMemo, useRef, useState } from 'react';
import { defaultPreferences, recommendPlans, timeLabel, getPlanPlaces } from './mockData.js';
import { sharePlanMessage } from './sharing.js';
import { sessionStatus, conditionsKey } from './planSession.js';
import { AppHeader, BottomNav } from './components/UI.jsx';
import ChatbotDemo from './components/ChatbotDemo.jsx';
import Dashboard from './screens/Dashboard.jsx';
import Recommendations from './screens/Recommendations.jsx';
import MapView from './screens/MapView.jsx';
import Profile from './screens/Profile.jsx';
function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function theme() { try { return localStorage.getItem('unigap-theme') === 'dark'; } catch { return false; } }
export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [dark, setDark] = useState(theme);
  const [preferences, setPreferences] = useState(() => ({ ...defaultPreferences, ...read('unigap-preferences', {}) }));
  const [mood, setMood] = useState('study');
  const [budget, setBudget] = useState(2);
  const [gapMinutes, setGapMinutes] = useState(90);
  const [hasFood, setHasFood] = useState(false);
  const [energy, setEnergy] = useState('medium');
  const [avoidCrowds, setAvoidCrowds] = useState(false);
  const [skippedIds, setSkippedIds] = useState([]);
  const [acceptedPlan, setAcceptedPlan] = useState(null);
  const [acceptedConditions, setAcceptedConditions] = useState('');
  const [mapPlan, setMapPlan] = useState(null);
  const [toast, setToast] = useState(null);
  const [shareText, setShareText] = useState('');
  const [epoch, setEpoch] = useState(Date.now);
  const [now, setNow] = useState(Date.now);
  const elapsed = Math.max(0, (now - epoch) / 60000);
  const elapsedMinute = Math.floor(elapsed);
  const remaining = Math.max(0, gapMinutes - elapsedMinute);
  const scrollRef = useRef(null);
  const reminderSent = useRef(null);
  const shareDialog = useRef(null);
  const shareOrigin = useRef(null);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); document.documentElement.style.colorScheme = dark ? 'dark' : 'light'; try { localStorage.setItem('unigap-theme', dark ? 'dark' : 'light'); } catch {} }, [dark]);
  useEffect(() => { try { localStorage.setItem('unigap-preferences', JSON.stringify(preferences)); } catch {} }, [preferences]);
  useEffect(() => { if (!toast || toast.reminder) return; const timer = setTimeout(() => setToast(null), 6500); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    const status = sessionStatus(acceptedPlan, elapsed, gapMinutes, preferences.notifications);
    if (status === 'expired') { setAcceptedPlan(null); setMapPlan(null); setToast({ text: 'Το κενό ολοκληρώθηκε. Καλή συνέχεια στο μάθημα!' }); }
    else if (status === 'reminder' && reminderSent.current !== acceptedPlan.id) { reminderSent.current = acceptedPlan.id; setToast({ text: `Ώρα επιστροφής: αναχώρησε στις ${timeLabel(acceptedPlan.departure)} για την Αίθουσα Β1.`, map: true, reminder: true }); }
  }, [acceptedPlan, elapsed, gapMinutes, preferences.notifications]);
  const key = conditionsKey({ mood, budget, gapMinutes, hasFood, energy, avoidCrowds, preferences });
  const recommendations = useMemo(() => recommendPlans({ mood, budget, preferences, gapMinutes: remaining, startMinute: 720 + elapsedMinute, hasFood, energy, avoidCrowds, skippedIds }), [mood, budget, preferences, remaining, elapsedMinute, hasFood, energy, avoidCrowds, skippedIds]);
  const navigate = next => { setTab(next); requestAnimationFrame(() => { if (scrollRef.current) { scrollRef.current.scrollTop = 0; scrollRef.current.focus(); } }); };
  const change = setter => value => { setter(value); setSkippedIds([]); };
  const onGap = (value, reset = false) => { setGapMinutes(value); setSkippedIds([]); if (reset) { setEpoch(Date.now()); setNow(Date.now()); setAcceptedPlan(null); setMapPlan(null); } };
  const onMap = plan => { setMapPlan(plan ?? acceptedPlan); navigate('map'); };
  const onAccept = plan => {
    if (plan.returnMinute > 720 + gapMinutes) { setToast({ text: 'Το πλάνο δεν χωράει πια. Διάλεξε μία ανανεωμένη πρόταση.' }); return; }
    setAcceptedPlan(plan); setAcceptedConditions(key); setMapPlan(plan); reminderSent.current = null;
    setToast({ text: `${acceptedPlan ? 'Το ενεργό πλάνο αντικαταστάθηκε: ' : 'Επιλέχθηκε: '}${plan.title}`, map: true });
    requestAnimationFrame(() => { if (tab === 'recommendations') { document.getElementById(`plan-${plan.id}`)?.scrollIntoView({ block: 'start' }); document.getElementById(`plan-${plan.id}`)?.focus({ preventScroll: true }); } });
  };
  const onFinish = reason => { setAcceptedPlan(null); setMapPlan(null); setToast({ text: reason === 'complete' ? 'Το πλάνο ολοκληρώθηκε!' : 'Το πλάνο ακυρώθηκε.' }); };
  const onShare = async plan => {
    const text = `Έχω κενό 12:00–${timeLabel(720+gapMinutes)} — πάμε στο ${plan.title} (${getPlanPlaces(plan).map(p=>p.name).join(' → ')}, ~${plan.price}€, επιστροφή ${timeLabel(plan.returnMinute)}); Ενδεικτικό πλάνο UniGap.`;
    shareOrigin.current = document.activeElement;
    const result = await sharePlanMessage(navigator, plan.title, text);
    if (result === 'shared') setToast({ text: 'Το πλάνο κοινοποιήθηκε.' });
    else if (result === 'copied') setToast({ text: 'Το μήνυμα αντιγράφηκε. Μπορείς να το στείλεις στην παρέα σου.' });
    else if (result === 'manual') { setShareText(text); shareDialog.current.showModal(); }
  };
  const controls = { mood, onMood: change(setMood), budget, onBudget: change(setBudget), gapMinutes, onGap, hasFood, onFood: change(setHasFood) };
  const actions = { onAccept, onMap, onFinish, onShare, onSkip: id => { setSkippedIds(ids=>[...ids,id]); setToast({ text: 'Το πλάνο παραλείφθηκε. Μπορείς να το επαναφέρεις.' }); } };
  const titles = { recommendations: ['Τα πλάνα σου','Μικρές ιδέες, μεγάλη διαφορά'], map: ['Χάρτης περιοχής','Η διαδρομή του διαλείμματός σου'], profile: ['Το προφίλ μου','Οι σταθερές προτιμήσεις σου'] };
  return <div className="app-stage"><div className="phone-frame">
    <AppHeader title={titles[tab]?.[0]} subtitle={titles[tab]?.[1]} dark={dark} onToggle={()=>setDark(d=>!d)} assistant={tab !== 'profile' ? <ChatbotDemo recommendations={recommendations} onPlan={plan=>{ navigate('recommendations'); requestAnimationFrame(()=>document.getElementById(`plan-${plan.id}`)?.focus()); }} onMap={onMap}/> : null}/>
    {toast && <div className="notice" role={toast.reminder ? 'alert' : 'status'}><span>{toast.text}</span>{toast.map && acceptedPlan && <button onClick={()=>onMap(acceptedPlan)}>Δες στον Χάρτη</button>}<button aria-label="Κλείσιμο ενημέρωσης" onClick={()=>setToast(null)}>×</button></div>}
    {acceptedPlan && key !== acceptedConditions && <div className="changed-banner"><span>Οι συνθήκες άλλαξαν.</span><button onClick={()=>navigate('recommendations')}>Άλλαξε πλάνο →</button></div>}
    <main ref={scrollRef} id="main-content" tabIndex={-1}>
      {tab === 'dashboard' ? <Dashboard controls={controls} acceptedPlan={acceptedPlan} elapsed={elapsed} reminder={preferences.notifications} onReminder={value=>setPreferences(p=>({...p,notifications:value}))} energy={energy} onEnergy={change(setEnergy)} onGenerate={()=>navigate('recommendations')} {...actions}/> : tab === 'recommendations' ? <Recommendations controls={controls} recommendations={recommendations} acceptedPlan={acceptedPlan} skippedIds={skippedIds} onReset={()=>setSkippedIds([])} avoidCrowds={avoidCrowds} onAvoid={change(setAvoidCrowds)} {...actions}/> : tab === 'map' ? <MapView maxWalking={preferences.maxWalking} plan={mapPlan ?? acceptedPlan} acceptedPlan={acceptedPlan} recommendations={recommendations} onAccept={onAccept}/> : <Profile dark={dark} onTheme={()=>setDark(d=>!d)} preferences={preferences} onPreferences={setPreferences} onReset={()=>{ setPreferences({...defaultPreferences}); setSkippedIds([]); setToast({text:'Οι προτιμήσεις επανήλθαν.'}); }}/>}
    </main><BottomNav active={tab} onChange={next=>{ if(next==='map') setMapPlan(acceptedPlan); navigate(next); }}/>
    <dialog className="chat-demo-dialog surface" ref={shareDialog} aria-labelledby="share-title" onClose={()=>shareOrigin.current?.focus()}><h2 id="share-title">Αντιγραφή μηνύματος</h2><p>Η αυτόματη αντιγραφή δεν είναι διαθέσιμη. Επίλεξε και αντέγραψε το μήνυμα:</p><textarea aria-label="Μήνυμα κοινοποίησης" readOnly value={shareText} onFocus={e=>e.target.select()}/><button className="primary" onClick={()=>shareDialog.current.close()}>Κλείσιμο</button></dialog>
  </div></div>;
}
