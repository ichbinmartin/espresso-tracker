import { useState, useRef } from 'react';
import type { Shot, Coffee } from '../types';

interface Props {
  shots: Shot[];
  coffees: Coffee[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onSelect: (shot: Shot) => void;
  onNewShot: () => void;
}

export default function ShotList({ shots, coffees, loading, onRefresh, onSelect, onNewShot }: Props) {
  const [filterCoffeeId, setFilterCoffeeId] = useState<string>('');
  const touchStartY = useRef(0);
  const [refreshing, setRefreshing] = useState(false);

  const filteredShots = filterCoffeeId
    ? shots.filter(s => s.coffee_id === filterCoffeeId)
    : shots;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = async (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientY - touchStartY.current;
    if (diff > 80 && window.scrollY === 0) {
      setRefreshing(true);
      await onRefresh();
      setRefreshing(false);
    }
  };

  const getCoffeeName = (shot: Shot) => {
    const coffee = shot.coffee || coffees.find(c => c.id === shot.coffee_id);
    return coffee ? `${coffee.roastery} – ${coffee.name}` : 'Unbekannt';
  };

  return (
    <div
      className="shot-list-page"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {refreshing && <div className="pull-refresh-indicator">Aktualisieren...</div>}

      <div className="list-header">
        <h2>Shots</h2>
        <select
          className="filter-select"
          value={filterCoffeeId}
          onChange={e => setFilterCoffeeId(e.target.value)}
        >
          <option value="">Alle Kaffees</option>
          {coffees.map(c => (
            <option key={c.id} value={c.id}>{c.roastery} – {c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="empty-state">Laden...</div>
      ) : filteredShots.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">☕</div>
          <p>Noch keine Shots erfasst.</p>
          <button className="btn btn-primary" onClick={onNewShot}>
            Ersten Shot erfassen
          </button>
        </div>
      ) : (
        <div className="shot-list">
          {filteredShots.map(shot => (
            <button key={shot.id} className="shot-card" onClick={() => onSelect(shot)}>
              <div className="shot-card__header">
                <span className="shot-card__date">
                  {new Date(shot.timestamp).toLocaleDateString('de-DE', {
                    day: '2-digit', month: '2-digit', year: '2-digit',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </span>
                <span className="shot-card__ratio">1:{shot.brew_ratio.toFixed(2)}</span>
              </div>
              <div className="shot-card__coffee">{getCoffeeName(shot)}</div>
              <div className="shot-card__details">
                <span>{shot.dose}g → {shot.yield_grams}g</span>
                <span>{shot.duration}s</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <button className="fab" onClick={onNewShot} aria-label="Neuer Shot">
        +
      </button>
    </div>
  );
}
