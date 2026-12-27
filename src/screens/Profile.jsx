import React from 'react';
import {
  Bell, Check, Compass, Footprints, GraduationCap,
  Laptop, Moon, RotateCcw, ShieldCheck, Sparkles, Sun, Trees, Users, Utensils, Wallet,
} from 'lucide-react';
import { UNIVERSITIES } from '../api.js';
import { SectionTitle, Toggle } from '../components/UI.jsx';

function SettingRow({ icon: Icon, colorClass, title, subtitle, children }) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] ${colorClass}`}>
        <Icon size={19} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">{title}</h3>
        <p className="mt-0.5 text-[10px] leading-4 text-[#9aab9d] dark:text-[#8ba697]">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function ScaleRow({ label, hint, value, onChange }) {
  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">{label}</h3>
          {hint && <p className="text-[10px] text-[#9aab9d] dark:text-[#8ba697]">{hint}</p>}
        </div>
        <span className="rounded-full bg-[#e6f5eb] px-2 py-0.5 text-[11px] font-black text-[#158361] dark:bg-[#31543f] dark:text-[#a1e8b8]">
          {value} / 5
        </span>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1.5" role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            className="chip min-h-[34px] py-1 text-[11px]"
            aria-pressed={value === n}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Profile({ dark, onTheme, profile, persona, personaLoading, backendOnline, onRetryBackend, onProfileChange, onReset }) {
  const setField = (key, val) => onProfileChange({ ...profile, [key]: val });
  const activeCampus = UNIVERSITIES.find(u => u.id === profile.university) ?? UNIVERSITIES[0];

  return (
    <div className="profile-layout space-y-5 pb-8">
      {/* Κεφαλίδα Φοιτητή */}
      <div className="overflow-hidden rounded-[26px] border border-[#e3ede3] bg-white dark:border-[#36513b] dark:bg-[#1d3327]">
        <div className="h-16 bg-[linear-gradient(110deg,#096e55,#33ad7b,#b5d779)] dark:bg-[linear-gradient(110deg,#154e3b,#267657,#617e48)]" />
        <div className="relative px-5 pb-5">
          <div className="-mt-7 grid h-14 w-14 place-items-center rounded-[19px] border-4 border-white bg-[#dcf2df] text-[21px] font-black text-[#117e5c] dark:border-[#1d3327] dark:bg-[#386345] dark:text-[#baf3ce]">
            Φ
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[19px] font-black tracking-[-.05em] text-[#213e2e] dark:text-[#ebfff0]">
                Το Προφίλ μου · {activeCampus.shortName}
              </h1>
              <p className="mt-0.5 text-[11px] text-[#91a69a] dark:text-[#a8c0ad]">
                {activeCampus.name} · {profile.study_year}ο έτος
              </p>
            </div>
            <span className="rounded-full bg-[#e8f9e9] px-2.5 py-1.5 text-[10px] font-bold text-[#0c855b] dark:bg-[#30553d] dark:text-[#b5e6bd]">
              ✨ {persona ? persona.name_el : 'Το προφίλ μου'}
            </span>
          </div>
        </div>
      </div>

      {/* Κάρτα Προφίλ Διαλείμματος */}
      <section aria-live="polite">
        <SectionTitle eyebrow="ΤΟ ΣΤΥΛ ΔΙΑΛΕΙΜΜΑΤΟΣ ΣΟΥ" title="Ο τύπος φοιτητή σου" />
        <div className="rounded-[24px] border border-[#cde5d5] bg-[linear-gradient(135deg,#f3fbf5,#ffffff)] p-4 dark:border-[#355a43] dark:bg-[linear-gradient(135deg,#1b3528,#1c3126)]">
          {persona ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-[#08795a] text-white">
                    <Sparkles size={19} />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0c855b] dark:text-[#8fe0b5]">
                      Προφίλ διαλείμματος
                    </span>
                    <h3 className="text-[15px] font-black text-[#1a3428] dark:text-[#edfff2]">{persona.name_el}</h3>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                    persona.is_borderline
                      ? 'bg-[#fff1d6] text-[#8a5212] dark:bg-[#4c3b21] dark:text-[#f5d491]'
                      : 'bg-[#e3f6ea] text-[#117551] dark:bg-[#244c38] dark:text-[#a7e9be]'
                  }`}
                >
                  {persona.is_borderline ? 'Συνδυαστικό προφίλ' : 'Ξεκάθαρο προφίλ'}
                </span>
              </div>

              <p className="mt-2.5 text-[12px] leading-relaxed text-[#355343] dark:text-[#cde4d4]">
                {persona.tagline_el}
              </p>

              {persona.is_borderline && (
                <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-[#fff4df] px-3 py-2 text-[11px] font-semibold text-[#7d4910] dark:bg-[#473822] dark:text-[#f5d598]">
                  <Compass size={14} className="shrink-0" />
                  <span>Συνδυάζεις συνήθειες και από το προφίλ «{persona.second_name_el}».</span>
                </p>
              )}

              <div className="mt-3 rounded-xl border border-[#dcece1] bg-white/80 px-3 py-2.5 text-[11px] leading-relaxed text-[#2b4c3b] dark:border-[#345441] dark:bg-[#162920] dark:text-[#bfe2ca]">
                <strong>Συμβουλή για τα κενά σου:</strong> {persona.tip_el}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#526c5d] dark:text-[#b0c9b9]">
              <div className="flex items-center gap-3">
                <Compass size={18} className="shrink-0 text-[#08795a]" />
                <span>
                  {personaLoading
                    ? 'Ανανέωση του προφίλ διαλείμματός σου...'
                    : backendOnline
                      ? 'Άλλαξε μια προτίμηση για να ανανεωθεί το προφίλ σου.'
                      : 'Το προφίλ διαλείμματός σου δεν είναι διαθέσιμο αυτή τη στιγμή.'}
                </span>
              </div>
              {!backendOnline && onRetryBackend && (
                <button type="button" className="text-action text-[11px]" onClick={onRetryBackend}>
                  Δοκίμασε ξανά
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Σχολή & Βασικά Όρια */}
      <section>
        <SectionTitle eyebrow="ΒΑΣΙΚΑ ΣΤΟΙΧΕΙΑ" title="Σχολή, Έτος & Όρια" />
        <div className="divide-y divide-[#edf1ec] rounded-[24px] border border-[#e5eee6] bg-white px-4 dark:divide-[#345140] dark:border-[#304b3a] dark:bg-[#1c3126]">
          <div className="py-3.5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#e7f5ee] text-[#147d5b] dark:bg-[#2a4f3c] dark:text-[#a5e6be]">
                <GraduationCap size={19} />
              </div>
              <div>
                <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Πανεπιστήμιο</h3>
                <p className="text-[10px] text-[#9aab9d] dark:text-[#94b09e]">Δείχνει προτάσεις και σημεία γύρω από τη σχολή σου</p>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {UNIVERSITIES.map(u => (
                <button
                  key={u.id}
                  type="button"
                  className="chip min-h-[36px] text-[11px]"
                  aria-pressed={profile.university === u.id}
                  onClick={() => setField('university', u.id)}
                >
                  {u.shortName}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Έτος σπουδών</h3>
              <span className="text-[11px] font-bold text-[#158361] dark:text-[#a1e8b8]">{profile.study_year}ο έτος</span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5" role="group" aria-label="Έτος σπουδών">
              {[1, 2, 3, 4, 5].map(yr => (
                <button
                  key={yr}
                  type="button"
                  className="chip min-h-[34px] py-1 text-[11px]"
                  aria-pressed={profile.study_year === yr}
                  onClick={() => setField('study_year', yr)}
                >
                  {yr === 5 ? '5ο+' : `${yr}ο`}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3.5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#fff3df] text-[#b87929] dark:bg-[#524026] dark:text-[#f0c987]">
                <Wallet size={19} />
              </div>
              <div>
                <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Τυπικό budget διαλείμματος</h3>
                <p className="text-[10px] text-[#9aab9d] dark:text-[#94b09e]">Προσαρμόζει τις προτάσεις στα συνήθη έξοδά σου</p>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5" role="group" aria-label="Τυπικό budget">
              {[0, 4, 8, 15].map(eur => (
                <button
                  key={eur}
                  type="button"
                  className="chip min-h-[34px] py-1 text-[11px]"
                  aria-pressed={profile.typical_budget_eur === eur}
                  onClick={() => setField('typical_budget_eur', eur)}
                >
                  {eur === 0 ? '0€' : `Έως ${eur}€`}
                </button>
              ))}
            </div>
          </div>

          <div className="py-3.5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#f1edfc] text-[#7760a1] dark:bg-[#43365b] dark:text-[#d3baeb]">
                <Footprints size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Μέγιστο περπάτημα</h3>
                <p className="text-[10px] text-[#9aab9d] dark:text-[#94b09e]">Μέγιστη απόσταση μίας κατεύθυνσης από τη σχολή</p>
              </div>
              <span className="rounded-full bg-[#e6f5eb] px-2.5 py-1 text-[11px] font-black text-[#158361] dark:bg-[#31543f] dark:text-[#a1e8b8]">
                {profile.max_walk_min} λεπτά
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="20"
              step="1"
              value={profile.max_walk_min}
              onChange={e => setField('max_walk_min', Number(e.target.value))}
              aria-label="Μέγιστος χρόνος περπατήματος"
              className="mt-3.5 w-full accent-[#0e8d63]"
            />
            <div className="flex justify-between text-[9px] font-semibold text-[#a7b8ac] dark:text-[#86a28f]">
              <span>5 λεπτά</span>
              <span>20 λεπτά</span>
            </div>
          </div>
        </div>
      </section>

      {/* Βαθμολογίες Ενδιαφέροντος (1-5) */}
      <section>
        <SectionTitle eyebrow="ΕΝΔΙΑΦΕΡΟΝΤΑ (1–5)" title="Πόσο συχνά επιλέγεις;" />
        <div className="divide-y divide-[#edf1ec] rounded-[24px] border border-[#e5eee6] bg-white px-4 dark:divide-[#345140] dark:border-[#304b3a] dark:bg-[#1c3126]">
          <ScaleRow
            label="📚 Διάβασμα & μελέτη"
            hint="Βιβλιοθήκες, αναγνωστήρια και study cafes"
            value={profile.pref_study}
            onChange={v => setField('pref_study', v)}
          />
          <ScaleRow
            label="☕ Καφές"
            hint="Γρήγορο ρόφημα ή διάλειμμα καφέ κοντά στη σχολή"
            value={profile.pref_coffee}
            onChange={v => setField('pref_coffee', v)}
          />
          <ScaleRow
            label="🥪 Φαγητό"
            hint="Φούρνος, γρήγορο γεύμα ή κολατσιό"
            value={profile.pref_food}
            onChange={v => setField('pref_food', v)}
          />
          <ScaleRow
            label="🌿 Χαλάρωση & βόλτα"
            hint="Πάρκα, πλατείες και αποφόρτιση εκτός αίθουσας"
            value={profile.pref_relax}
            onChange={v => setField('pref_relax', v)}
          />
        </div>
      </section>

      {/* Περιβάλλον & Συνήθειες */}
      <section>
        <SectionTitle eyebrow="ΣΥΝΗΘΕΙΕΣ & ΠΕΡΙΒΑΛΛΟΝ" title="Πώς προτιμάς το διάλειμμά σου" />
        <div className="divide-y divide-[#edf1ec] rounded-[24px] border border-[#e5eee6] bg-white px-4 dark:divide-[#345140] dark:border-[#304b3a] dark:bg-[#1c3126]">
          <ScaleRow
            label="Προτίμηση ησυχίας"
            hint="1 = μου αρέσει η ζωντάνια · 5 = θέλω απόλυτη ησυχία"
            value={profile.prefers_quiet}
            onChange={v => setField('prefers_quiet', v)}
          />
          <ScaleRow
            label="Ανοχή σε συνωστισμό"
            hint="1 = αποφεύγω ουρές/πολυκοσμία · 5 = δεν με ενοχλεί"
            value={profile.crowd_tolerance}
            onChange={v => setField('crowd_tolerance', v)}
          />

          <div className="py-3.5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#eaf2ff] text-[#3c6cb0] dark:bg-[#2c3f5e] dark:text-[#b6d2ff]">
                <Users size={19} />
              </div>
              <div>
                <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Κοινωνική προτίμηση</h3>
                <p className="text-[10px] text-[#9aab9d] dark:text-[#8ba697]">Συνήθης τρόπος αξιοποίησης των κενών</p>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5" role="group" aria-label="Κοινωνική προτίμηση">
              {[
                { id: 'solo', label: 'Μόνος/η' },
                { id: 'group', label: 'Με παρέα' },
                { id: 'any', label: 'Ευέλικτα' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  className="chip min-h-[34px] py-1 text-[11px]"
                  aria-pressed={profile.social_pref === opt.id}
                  onClick={() => setField('social_pref', opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <SettingRow
            icon={Laptop}
            colorClass="bg-[#e7f1fd] text-[#2864a8] dark:bg-[#29415c] dark:text-[#b4d5ff]"
            title="Χρειάζομαι Wi-Fi για μελέτη"
            subtitle="Προτεραιότητα σε χώρους με επιβεβαιωμένο Wi-Fi"
          >
            <Toggle
              checked={Boolean(profile.needs_wifi_power)}
              onChange={val => setField('needs_wifi_power', val ? 1 : 0)}
              label="Χρειάζομαι Wi-Fi για μελέτη"
            />
          </SettingRow>

          <SettingRow
            icon={Utensils}
            colorClass="bg-[#fef2dc] text-[#b47425] dark:bg-[#544027] dark:text-[#f2ca8f]"
            title="Φέρνω συχνά φαγητό από το σπίτι"
            subtitle="Ενεργοποιεί δωρεάν προτάσεις κολατσιού σε κοντινό πάρκο"
          >
            <Toggle
              checked={Boolean(profile.brings_food_often)}
              onChange={val => setField('brings_food_often', val ? 1 : 0)}
              label="Φέρνω συχνά φαγητό από το σπίτι"
            />
          </SettingRow>

          <SettingRow
            icon={Trees}
            colorClass="bg-[#e7f5e7] text-[#28885c] dark:bg-[#2d5339] dark:text-[#a9e2b5]"
            title="Μόνο ήσυχες βιβλιοθήκες"
            subtitle="Αυστηρό φίλτρο: κρύβει μη ήσυχους χώρους από τα αποτελέσματα"
          >
            <Toggle
              checked={Boolean(profile.quiet_only)}
              onChange={val => setField('quiet_only', val)}
              label="Μόνο ήσυχες βιβλιοθήκες"
            />
          </SettingRow>

          <SettingRow
            icon={Bell}
            colorClass="bg-[#fff1dc] text-[#bc843d] dark:bg-[#58452d] dark:text-[#e6c18a]"
            title="Ειδοποιήσεις επιστροφής"
            subtitle="Υπενθύμιση 10′ πριν την αναχώρηση όσο η εφαρμογή είναι ανοιχτή"
          >
            <Toggle
              checked={Boolean(profile.notifications)}
              onChange={val => setField('notifications', val)}
              label="Ειδοποιήσεις επιστροφής"
            />
          </SettingRow>
        </div>
      </section>

      {/* Εμφάνιση */}
      <section>
        <SectionTitle eyebrow="ΕΜΦΑΝΙΣΗ" title="Προσαρμογή θέματος" />
        <div className="rounded-[24px] border border-[#e5eee6] bg-white p-4 dark:border-[#304b3a] dark:bg-[#1c3126]">
          <div className="mb-3 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#eaf0ff] text-[#5076ba] dark:bg-[#364463] dark:text-[#c1d4ff]">
              <Moon size={19} />
            </div>
            <div>
              <h3 className="text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Θέμα εμφάνισης</h3>
              <p className="text-[10px] text-[#9aab9d] dark:text-[#92aa99]">Αλλάζει όλη την εφαρμογή</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => dark && onTheme()}
              aria-pressed={!dark}
              className={`flex items-center justify-center gap-2 rounded-[15px] border p-3 text-[12px] font-extrabold transition ${
                !dark
                  ? 'border-[#0e946a] bg-[#eaf8ef] text-[#0b7958] dark:border-[#69bd8f]'
                  : 'border-[#e4eee7] bg-[#f9fbf9] text-[#819587] dark:border-[#3b5541] dark:bg-[#294334] dark:text-[#b5d2bb]'
              }`}
            >
              <Sun size={16} /> Φωτεινό {!dark && <Check size={14} />}
            </button>
            <button
              type="button"
              onClick={() => !dark && onTheme()}
              aria-pressed={dark}
              className={`flex items-center justify-center gap-2 rounded-[15px] border p-3 text-[12px] font-extrabold transition ${
                dark
                  ? 'border-[#72c597] bg-[#315e42] text-[#c9f9d6]'
                  : 'border-[#e4eee7] bg-[#f9fbf9] text-[#819587]'
              }`}
            >
              <Moon size={16} /> Σκοτεινό {dark && <Check size={14} />}
            </button>
          </div>
        </div>
      </section>

      {/* Απόρρητο & Επαναφορά */}
      <section className="rounded-[23px] border border-[#e6eee6] bg-white px-4 py-3 dark:border-[#304b3a] dark:bg-[#1c3126]">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-[#e9f8ee] text-[#0b9168] dark:bg-[#31553e] dark:text-[#9be4b3]">
            <ShieldCheck size={19} />
          </div>
          <div>
            <h3 className="mt-1 text-[12px] font-extrabold text-[#2c4838] dark:text-[#e7f7eb]">Τα δεδομένα σου</h3>
            <p className="mt-1 text-[10px] leading-[1.7] text-[#92a598] dark:text-[#a3bda8]">
              Οι προτιμήσεις σου αποθηκεύονται στη συσκευή σου και χρησιμοποιούνται μόνο για την εξατομίκευση των προτάσεών σου, χωρίς καταγραφή τοποθεσίας (GPS) ή κοινοποίηση σε τρίτους.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-[13px] border border-[#d8e9dd] px-3 py-2.5 text-[11px] font-extrabold text-[#3a7757] transition hover:bg-[#f1f8f1] dark:border-[#45664c] dark:text-[#b0e1bd] dark:hover:bg-[#294332]"
        >
          <RotateCcw size={14} /> Επαναφορά προφίλ & προτιμήσεων
        </button>
      </section>

      <div className="pb-3 text-center">
        <p className="text-[12px] font-black text-[#5a8170] dark:text-[#b4d8bf]">
          unigap<span className="text-[#0b9870]">.</span>
        </p>
        <p className="mt-1 text-[10px] text-[#a2b4a7] dark:text-[#779782]">
          Έκδοση 3 · Έξυπνος οδηγός διαλείμματος για φοιτητές
        </p>
      </div>
    </div>
  );
}
