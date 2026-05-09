import { useState } from 'react';
import type { Shot, Coffee } from '../types';

interface Props {
  shot: Shot;
  coffees: Coffee[];
  onBack: () => void;
  onEdit: (shot: Shot) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function ShotDetail({ shot, coffees, onBack, onEdit, onDelete }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const coffee = shot.coffee || coffees.find(c => c.id === shot.coffee_id);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(shot.id);
      onBack();
    } catch (err: any) {
      alert(err.message || 'Fehler beim Löschen');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="detail-page">
      <div className="detail-header">
        <button className="btn-icon" onClick={onBack}>←</button>
        <h2>Shot-Details</h2>
        <div style={{ width: 44 }} />
      </div>

      <div className="detail-card">
        <div className="detail-section">
          <h3>Kaffee</h3>
          {coffee ? (
            <>
              <div className="detail-row">
                <span>Rösterei</span><span>{coffee.roastery}</span>
              </div>
              <div className="detail-row">
                <span>Bezeichnung</span><span>{coffee.name}</span>
              </div>
              <div className="detail-row">
                <span>Röstdatum</span>
                <span>{new Date(coffee.roast_date).toLocaleDateString('de-DE')}</span>
              </div>
              {coffee.variety && (
                <div className="detail-row">
                  <span>Varietät</span><span>{coffee.variety}</span>
                </div>
              )}
            </>
          ) : (
            <p>Kaffee nicht gefunden</p>
          )}
        </div>

        <div className="detail-section">
          <h3>Extraktion</h3>
          <div className="detail-row">
            <span>Datum & Uhrzeit</span>
            <span>{new Date(shot.timestamp).toLocaleString('de-DE')}</span>
          </div>
          <div className="detail-row">
            <span>Mahlgrad</span><span>{shot.grind_size}</span>
          </div>
          <div className="detail-row">
            <span>Dose</span><span>{shot.dose} g</span>
          </div>
          <div className="detail-row">
            <span>Bezugsdauer</span><span>{shot.duration} s</span>
          </div>
          <div className="detail-row">
            <span>Yield</span><span>{shot.yield_grams} g</span>
          </div>
          <div className="detail-row highlight">
            <span>Brew Ratio</span><span>1 : {shot.brew_ratio.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="detail-actions">
        <button className="btn btn-primary btn-full" onClick={() => onEdit(shot)}>
          Bearbeiten
        </button>
        {!confirmDelete ? (
          <button className="btn btn-danger btn-full" onClick={() => setConfirmDelete(true)}>
            Löschen
          </button>
        ) : (
          <div className="confirm-delete">
            <p>Shot wirklich löschen?</p>
            <div className="confirm-delete__actions">
              <button className="btn btn-secondary" onClick={() => setConfirmDelete(false)}>
                Abbrechen
              </button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Löschen...' : 'Endgültig löschen'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
