import { useState } from 'react';
import CoffeeModal from '../components/CoffeeModal';
import type { Coffee, CoffeeFormData } from '../types';

interface Props {
  coffees: Coffee[];
  onAdd: (data: CoffeeFormData) => Promise<Coffee>;
  onUpdate: (id: string, data: CoffeeFormData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function CoffeesPage({ coffees, onAdd, onUpdate, onDelete }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editCoffee, setEditCoffee] = useState<Coffee | null>(null);
  const [error, setError] = useState('');

  const handleSave = async (data: CoffeeFormData) => {
    if (editCoffee) {
      await onUpdate(editCoffee.id, data);
    } else {
      await onAdd(data);
    }
  };

  const handleDelete = async (coffee: Coffee) => {
    if (!confirm(`"${coffee.roastery} – ${coffee.name}" wirklich löschen?`)) return;
    try {
      await onDelete(coffee.id);
      setError('');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="coffees-page">
      <div className="list-header">
        <h2>Kaffees</h2>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditCoffee(null); setModalOpen(true); }}>
          + Neu
        </button>
      </div>

      {error && <div className="form-error" style={{ margin: '0 1rem' }}>{error}</div>}

      {coffees.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">☕</div>
          <p>Noch keine Kaffees angelegt.</p>
          <button className="btn btn-primary" onClick={() => { setEditCoffee(null); setModalOpen(true); }}>
            Ersten Kaffee anlegen
          </button>
        </div>
      ) : (
        <div className="coffee-list">
          {coffees.map(c => (
            <div key={c.id} className="coffee-card">
              <div className="coffee-card__info">
                <strong>{c.roastery}</strong>
                <span>{c.name}</span>
                <small>
                  Geröstet: {new Date(c.roast_date).toLocaleDateString('de-DE')}
                  {c.variety && ` · ${c.variety}`}
                </small>
              </div>
              <div className="coffee-card__actions">
                <button
                  className="btn-icon"
                  onClick={() => { setEditCoffee(c); setModalOpen(true); }}
                  title="Bearbeiten"
                >
                  ✎
                </button>
                <button
                  className="btn-icon btn-icon--danger"
                  onClick={() => handleDelete(c)}
                  title="Löschen"
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CoffeeModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditCoffee(null); }}
        onSave={handleSave}
        initialData={editCoffee}
      />
    </div>
  );
}
