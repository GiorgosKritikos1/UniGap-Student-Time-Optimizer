import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { chatPlanForAction, postChatMessage } from '../api.js';

const questions = [
  'Τι χωράει στο κενό μου;',
  'Θέλω κάπου χωρίς πολύ κόσμο.',
  'Νιώθω κουρασμένος από τα μαθήματα.',
];

export default function ChatbotDemo({ payload, campusName, placesById, startMinute, remaining, onPlan, onMap }) {
  const dialog = useRef(null);
  const launcher = useRef(null);
  const input = useRef(null);
  const history = useRef(null);
  const pending = useRef(null);
  const [message, setMessage] = useState('');
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const quick = turns.at(-1)?.reply?.quick_questions ?? questions;

  useEffect(() => () => pending.current?.controller.abort(), []);
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [turns, busy, error]);

  async function send(text) {
    const prompt = text.trim();
    if (!prompt || pending.current) return;
    if (remaining < 30) {
      setError('Το τρέχον κενό είναι μικρότερο από 30′. Επίλεξε νέο κενό από την Αρχική.');
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), 15000);
    pending.current = { controller, prompt };
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const reply = await postChatMessage({ ...payload, message: prompt, top_n: 3 }, controller.signal);
      if (controller.signal.aborted) return;
      const actions = reply.actions.map(action => ({
        ...action,
        plan: chatPlanForAction(reply, action, { placesById, campusName, startMinute, message: prompt }),
      })).filter(a => a.plan && ['show_map', 'open_plan'].includes(a.action));
      setTurns(prev => [...prev.slice(-9), { prompt, reply, actions }]);
    } catch {
      if (pending.current?.controller !== controller) return;
      setMessage(prompt);
      setError('Η απάντηση δεν έφτασε. Έλεγξε τη σύνδεση και στείλε ξανά το μήνυμα.');
    } finally {
      clearTimeout(timeout);
      if (pending.current?.controller === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  function close() {
    if (pending.current) {
      setMessage(pending.current.prompt);
      pending.current.controller.abort();
      pending.current = null;
    }
    setBusy(false);
    launcher.current?.focus();
  }

  return <>
    <button ref={launcher} className="assistant-launcher" aria-label="Βοηθός UniGap" aria-haspopup="dialog"
      onClick={() => { dialog.current.showModal(); input.current.focus(); }}><MessageCircle size={20}/></button>
    <dialog ref={dialog} className="chat-demo-dialog surface assistant" aria-labelledby="chat-title"
      aria-describedby="chat-description" onClose={close}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="chat-title">Βοηθός UniGap</h2>
          <p className="muted">{campusName} · {remaining}′ διαθέσιμα · έως {payload.session_budget_eur} €</p>
        </div>
        <button className="chip" aria-label="Κλείσιμο συνομιλίας" onClick={() => dialog.current.close()}><X size={19}/></button>
      </div>
      <div className="chat-log" ref={history} role="log" aria-label="Συνομιλία">
        <p id="chat-description" className="muted">Τι θα ήθελες να κάνεις στο κενό σου; Γράψε στα ελληνικά ή σε Greeklish. Κάθε ερώτηση ξεκινά από τα φίλτρα σου.</p>
        {turns.map(({ prompt, reply, actions }, i) => <div key={i}>
          <p className="chat-question">{prompt}</p>
          <div className="chat-answer">
            <p>{reply.answer}</p>
            {reply.chips.length > 0 && <div className="chat-chips">
              {reply.chips.map(chip => <span key={chip}>{chip}</span>)}
            </div>}
            {i === turns.length - 1 && !busy && actions.length > 0 &&
              <div className="mt-3 flex flex-wrap gap-2">
                {actions.map(a => <button key={a.action} className={a.action === 'open_plan' ? 'primary' : 'chip'}
                  onClick={() => {
                    dialog.current.close();
                    (a.action === 'show_map' ? onMap : onPlan)(a.plan);
                  }}>{a.label}</button>)}
              </div>}
          </div>
        </div>)}
        {busy && <p className="muted mt-2" role="status">Ψάχνω πλάνα για σένα…</p>}
        {error && <p className="warning mt-2 text-sm" role="alert">{error}</p>}
      </div>
      <div className="chat-quick">
        {quick.map(q => <button key={q} className="chip" disabled={busy} onClick={() => send(q)}>{q}</button>)}
      </div>
      <form className="chat-compose" onSubmit={event => { event.preventDefault(); send(message); }}>
        <input ref={input} aria-label="Μήνυμα στον Βοηθό" maxLength={500} autoComplete="off"
          placeholder="π.χ. Καφές με 4€ σε 45 λεπτά" value={message} readOnly={busy}
          onChange={event => setMessage(event.target.value)} />
        <button type="submit" className="primary" aria-label="Αποστολή" disabled={busy || !message.trim()}><Send size={18}/></button>
      </form>
    </dialog>
  </>;
}
