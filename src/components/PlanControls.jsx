import React from 'react';
import { moods, budgetOptions, timeLabel } from '../mockData.js';

export function GapControls({ gapMinutes, onGap }) {
  return (
    <div className="gap-controls">
      <div className="flex flex-wrap gap-2">
        {[-15, 15, 30].map(n => (
          <button
            className="chip"
            key={n}
            onClick={() => onGap(Math.max(30, Math.min(180, gapMinutes + n)))}
            disabled={n < 0 ? gapMinutes <= 30 : gapMinutes + n > 180}
          >
            {n > 0 ? '+' : '−'}{Math.abs(n)}′
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="text-action" onClick={() => onGap(150)}>Ακυρώθηκε το μάθημα</button>
        <button className="text-action" onClick={() => onGap(90, true)}>Επαναφορά</button>
      </div>
    </div>
  );
}

export default function PlanControls({
  mood,
  onMood,
  budget,
  onBudget,
  hasFood,
  onFood,
  gapMinutes,
  onGap,
  startMinute = 720,
  compact = false,
}) {
  return (
    <section className={`controls-panel ${compact ? 'compact-controls' : ''}`} aria-label="Προσαρμογή προτάσεων">
      {compact && (
        <details>
          <summary>Αλλαγή διάρκειας · {gapMinutes}′ έως {timeLabel(startMinute + gapMinutes)}</summary>
          <GapControls gapMinutes={gapMinutes} onGap={onGap} />
        </details>
      )}
      <fieldset>
        <legend>Τι έχεις όρεξη να κάνεις;</legend>
        <div className="mood-options">
          {moods.map(m => (
            <button className="chip" key={m.id} aria-pressed={mood === m.id} onClick={() => onMood(m.id)}>
              <span aria-hidden="true">{m.emoji}</span> {m.label}
            </button>
          ))}
        </div>
      </fieldset>
      {mood === 'food' && (
        <fieldset>
          <legend>Το φαγητό σου</legend>
          <div className="food-options">
            <button className="chip" aria-pressed={!hasFood} onClick={() => onFood(false)}>Θέλω να αγοράσω φαγητό</button>
            <button className="chip" aria-pressed={hasFood} onClick={() => onFood(true)}>Έχω φαγητό μαζί μου</button>
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend>Πόσα θέλεις να ξοδέψεις;</legend>
        <div className="budget-options">
          {budgetOptions.map(b => (
            <button className="chip" key={b.id} aria-pressed={budget === b.id} onClick={() => onBudget(b.id)}>
              {b.label}
            </button>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
