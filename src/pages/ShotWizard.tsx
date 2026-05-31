import { useState, useEffect } from 'react';
import { useStopwatch } from '../hooks/useStopwatch';
import CoffeeModal from '../components/CoffeeModal';
import TimerBar from '../components/TimerBar';
import { formatBrewRatio } from '../lib/calc';
import type { Coffee, ShotFormData, Shot, CoffeeFormData } from '../types';

interface Props {
  coffees: Coffee[];
  onSave: (form: ShotFormData) => Promise<Shot>;
  onAddCoffee: (form: CoffeeFormData) => Promise<Coffee>;
  onCancel: () => void;
  lastShot?: Shot | null;
  editShot?: Shot | null;
}

export default function ShotWizard({ coffees, onSave, onAddCoffee, onCancel, lastShot, editShot }: Props) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ShotFormData>({
    coffee_id: '',
    timestamp: new Date().toISOString(),
    grind_size: null,
    dose: null,
    duration: null,
    yield_grams: null,
  });
  const [coffeeModalOpen, setCoffeeModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [manualDuration, setManualDuration] = useState('');

  const stopwatch = useStopwatch();

  // Init from editShot
  useEffect(() => {
    if (editShot) {
      setForm({
        coffee_id: editShot.coffee_id,
        timestamp: editShot.timestamp,
        grind_size: editShot.grind_size,
        dose: editShot.dose,
        duration: editShot.duration,
        yield_grams: editShot.yield_grams,
      });
      stopwatch.setTime(editShot.duration);
      setManualDuration(String(editShot.duration));
    }
  }, [editShot]);

  const handleUseLastShot = () => {
    if (!lastShot) return;
    setForm({
      coffee_id: lastShot.coffee_id,
      timestamp: new Date().toISOString(),
      grind_size: lastShot.grind_size,
      dose: lastShot.dose,
      duration: lastShot.duration,
      yield_grams: lastShot.yield_grams,
    });
    stopwatch.setTime(lastShot.duration);
    setManualDuration(String(lastShot.duration));
  };

  const handleTimerToggle = () => {
    if (stopwatch.isRunning) {
      stopwatch.stop();
      setForm(f => ({ ...f, duration: stopwatch.elapsed }));
      setManualDuration(String(stopwatch.elapsed));
    } else {
      stopwatch.start();
    }
  };

  // Sync stopwatch into form when stopping
  useEffect(() => {
    if (!stopwatch.isRunning && stopwatch.elapsed > 0) {
      setForm(f => ({ ...f, duration: stopwatch.elapsed }));
      setManualDuration(String(stopwatch.elapsed));
    }
  }, [stopwatch.isRunning, stopwatch.elapsed]);

  const brewRatio = formatBrewRatio(form.yield_grams, form.dose);

  const canNext = (s: number) => {
    if (s === 1) return !!form.coffee_id;
    if (s === 2) return form.dose !== null && form.dose > 0 && form.grind_size !== null && form.grind_size > 0;
    if (s === 3) return form.duration !== null && form.duration > 0;
    if (s === 4) return form.yield_grams !== null && form.yield_grams > 0;
    return false;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(form);
      onCancel();
    } catch (err: any) {
      alert(err.message || 'Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCoffee = async (data: CoffeeFormData) => {
    const coffee = await onAddCoffee(data);
    setForm(f => ({ ...f, coffee_id: coffee.id }));
    return coffee;
  };

  const showTimerBar = step !== 3;

  return (
    <div className="wizard">
      <div className="wizard-header">
        <button className="btn-icon" onClick={onCancel}>✕</button>
        <h2>{editShot ? 'Shot bearbeiten' : 'Neuer Shot'}</h2>
        <div className="wizard-steps-indicator">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className={`step-dot ${s === step ? 'active' : s < step ? 'done' : ''}`}>
              {s}
            </div>
          ))}
        </div>
      </div>

      {showTimerBar && (
        <TimerBar
          elapsed={stopwatch.elapsed}
          isRunning={stopwatch.isRunning}
          onStartStop={handleTimerToggle}
          formatTime={stopwatch.formatTime}
        />
      )}

      <div className="wizard-body">
        {/* Step 1 – Kaffee */}
        {step === 1 && (
          <div className="wizard-step">
            <h3>Kaffee auswählen</h3>

            {!editShot && lastShot && (
              <button className="btn btn-outline btn-full" onClick={handleUseLastShot} style={{ marginBottom: '1rem' }}>
                ↻ Letzten Shot übernehmen
              </button>
            )}

            <div className="coffee-select">
              {coffees.map(c => (
                <button
                  key={c.id}
                  className={`coffee-option ${form.coffee_id === c.id ? 'selected' : ''}`}
                  onClick={() => setForm(f => ({ ...f, coffee_id: c.id }))}
                >
                  <strong>{c.roastery}</strong>
                  <span>{c.name}</span>
                  <small>{new Date(c.roast_date).toLocaleDateString('de-DE')}</small>
                </button>
              ))}
              <button className="coffee-option coffee-option--add" onClick={() => setCoffeeModalOpen(true)}>
                <span>+ Neuer Kaffee</span>
              </button>
            </div>

            <CoffeeModal
              open={coffeeModalOpen}
              onClose={() => setCoffeeModalOpen(false)}
              onSave={handleAddCoffee}
            />
          </div>
        )}

        {/* Step 2 – Vorbereitung */}
        {step === 2 && (
          <div className="wizard-step">
            <h3>Vorbereitung</h3>

            <div className="form-field">
              <label htmlFor="dose">Dose (g) *</label>
              <input
                id="dose"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={form.dose ?? ''}
                onChange={e => setForm(f => ({ ...f, dose: e.target.value ? parseFloat(e.target.value) : null }))}
                placeholder="z.B. 18.0"
                className="input-large"
              />
            </div>

            <div className="form-field">
              <label htmlFor="grindSize">Mahlgrad *</label>
              <input
                id="grindSize"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={form.grind_size ?? ''}
                onChange={e => setForm(f => ({ ...f, grind_size: e.target.value ? parseFloat(e.target.value) : null }))}
                placeholder="z.B. 8.5"
                className="input-large"
              />
            </div>
          </div>
        )}

        {/* Step 3 – Bezug (Stoppuhr) */}
        {step === 3 && (
          <div className="wizard-step wizard-step--timer">
            <h3>Bezug</h3>

            <div className="timer-display">
              <span className="timer-time">{stopwatch.formatTime(stopwatch.elapsed)}</span>
            </div>

            <div className="timer-controls">
              <button
                type="button"
                className={`btn-timer ${stopwatch.isRunning ? 'btn-timer--stop' : 'btn-timer--start'}`}
                onClick={handleTimerToggle}
              >
                {stopwatch.isRunning ? 'Stopp' : 'Start'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { stopwatch.reset(); setForm(f => ({ ...f, duration: null })); setManualDuration(''); }}
              >
                Reset
              </button>
            </div>

            <div className="form-field" style={{ marginTop: '1.5rem' }}>
              <label htmlFor="manualDuration">Oder manuell eingeben (Sekunden)</label>
              <input
                id="manualDuration"
                type="number"
                inputMode="numeric"
                min="0"
                value={manualDuration}
                onChange={e => {
                  setManualDuration(e.target.value);
                  const val = parseInt(e.target.value);
                  if (!isNaN(val) && val > 0) {
                    setForm(f => ({ ...f, duration: val }));
                    stopwatch.setTime(val);
                  }
                }}
                placeholder="z.B. 28"
              />
            </div>
          </div>
        )}

        {/* Step 4 – Yield */}
        {step === 4 && (
          <div className="wizard-step">
            <h3>Yield</h3>

            <div className="form-field">
              <label htmlFor="yieldGrams">Espressomenge (g) *</label>
              <input
                id="yieldGrams"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={form.yield_grams ?? ''}
                onChange={e => setForm(f => ({ ...f, yield_grams: e.target.value ? parseFloat(e.target.value) : null }))}
                placeholder="z.B. 36.0"
                className="input-large"
              />
            </div>

            <div className="brew-ratio-display">
              <span className="brew-ratio-label">Brew Ratio</span>
              <span className="brew-ratio-value">1 : {brewRatio}</span>
            </div>

            <div className="shot-summary">
              <div className="summary-row">
                <span>Dose</span><span>{form.dose} g</span>
              </div>
              <div className="summary-row">
                <span>Bezugsdauer</span><span>{form.duration} s</span>
              </div>
              <div className="summary-row">
                <span>Yield</span><span>{form.yield_grams ?? '–'} g</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="wizard-footer">
        {step > 1 && (
          <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>
            Zurück
          </button>
        )}
        <div className="wizard-footer-spacer" />
        {step < 4 ? (
          <button
            className="btn btn-primary"
            disabled={!canNext(step)}
            onClick={() => setStep(s => s + 1)}
          >
            Weiter
          </button>
        ) : (
          <button
            className="btn btn-primary"
            disabled={!canNext(4) || saving}
            onClick={handleSave}
          >
            {saving ? 'Speichern...' : 'Speichern'}
          </button>
        )}
      </div>
    </div>
  );
}
