import React, { useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
export default function ChatbotDemo({ recommendations, onPlan, onMap }) {
  const dialog = useRef(null), launcher = useRef(null);
  const [example, setExample] = useState(null);
  const questions = ['Τι χωράει στο κενό μου;', 'Θέλω κάπου χωρίς πολύ κόσμο.', 'Νιώθω κουρασμένος από τα μαθήματα.'];
  const candidate = example === 1 ? recommendations.find(p=>p.maxCrowd==='low') : example === 2 ? [...recommendations].sort((a,b)=>(a.walking+(a.quiet?0:10))-(b.walking+(b.quiet?0:10)))[0] : recommendations[0];
  const act = action => { dialog.current.close(); requestAnimationFrame(()=>action(candidate)); };
  return <><button ref={launcher} className="assistant-launcher" onClick={()=>dialog.current.showModal()} aria-label="Βοηθός UniGap" aria-haspopup="dialog"><MessageCircle size={20}/></button><dialog ref={dialog} className="chat-demo-dialog surface" aria-labelledby="chat-title" aria-describedby="chat-description" onClose={()=>launcher.current?.focus()}>
    <div className="flex items-center justify-between gap-3"><h2 id="chat-title">Βοηθός UniGap</h2><button className="chip" autoFocus aria-label="Κλείσιμο συνομιλίας" onClick={()=>dialog.current.close()}><X size={20}/></button></div>
    <p id="chat-description" className="muted my-3">Έτοιμες ερωτήσεις προεπισκόπησης — χωρίς ελεύθερη πληκτρολόγηση. Οι απαντήσεις χρησιμοποιούν τα τρέχοντα φίλτρα και ενδεικτικά δεδομένα.</p>
    <div className="space-y-2">{questions.map((q,i)=><button className="chip w-full" key={q} aria-pressed={example===i} onClick={()=>setExample(i)}>{q}</button>)}</div>
    {example !== null && <div className="chat-answer" aria-live="polite">{candidate ? <><p>Μια διαθέσιμη επιλογή είναι το «{candidate.title}»: {candidate.duration}′ συνολικά και περίπου {candidate.price}€. {candidate.buffer < 0 ? 'Απαιτεί μεγαλύτερο κενό πριν την αποδοχή.' : 'Δες τις λεπτομέρειες πριν επιλέξεις.'}</p><div className="plan-actions"><button className="primary" onClick={()=>act(onPlan)}>Άνοιξε το πλάνο</button><button className="chip" onClick={()=>act(onMap)}>Δείξε στον Χάρτη</button></div></> : <p>Δεν βρήκα κατάλληλη επιλογή με αυτά τα φίλτρα. Άλλαξε χρόνο, έξοδα ή απόσταση στα Πλάνα και στο Προφίλ.</p>}</div>}
  </dialog></>;
}
