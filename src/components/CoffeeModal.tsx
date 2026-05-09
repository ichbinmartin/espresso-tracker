import { useState, useEffect } from 'react';
import type { CoffeeFormData, Coffee } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: CoffeeFormData) => Promise<Coffee | void>;
  initialData?: Coffee | null;
}

export default function CoffeeModal({ open, onClose, onSave, initialData }: Props) {
  const [form, setForm] = useState<CoffeeFormData>({
    roastery: '',
    name: '',
    roast_date: new Date().toISOString().split('T')[0],
    variety: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        roastery: initialData.roastery,
        name: initialData.name,
        roast_date: initialData.roast_date,
        variety: initialData.variety || '',
      });
    } else {
      setForm({
        roastery: '',
        name: '',
        roast_date: new Date().toISOString().split('T')[0],
        variety: '',
      });
    }
    setError('');
  }, [initialData, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Fehler beim Speichern');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{initialData ? 'Kaffee bearbeiten' : 'Neuer Kaffee'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="roastery">Rösterei *</label>
            <input
              id="roastery"
              type="text"
              value={form.roastery}
              onChange={e => setForm(f => ({ ...f, roastery: e.target.value }))}
              required
              placeholder="z.B. The Barn"
            />
          </div>

          <div className="form-field">
            <label htmlFor="coffeeName">Bezeichnung *</label>
            <input
              id="coffeeName"
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
              placeholder="z.B. Ethiopia Guji"
            />
          </div>

          <div className="form-field">
            <label htmlFor="roastDate">Röstdatum *</label>
            <input
              id="roastDate"
              type="date"
              value={form.roast_date}
              onChange={e => setForm(f => ({ ...f, roast_date: e.target.value }))}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="variety">Varietät</label>
            <input
              id="variety"
              type="text"
              value={form.variety}
              onChange={e => setForm(f => ({ ...f, variety: e.target.value }))}
              placeholder="z.B. SL28, Geisha"
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Speichern...' : 'Speichern'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
