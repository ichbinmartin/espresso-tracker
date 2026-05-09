import { useState, useMemo } from 'react';
import {
  Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Line, ComposedChart,
} from 'recharts';
import type { Shot, Coffee } from '../types';

interface Props {
  shots: Shot[];
  coffees: Coffee[];
  onNewShot: () => void;
}

interface DataPoint {
  coffeeAge: number;
  extractionValue: number;
  shot: Shot;
}

export default function AnalysisPage({ shots, coffees, onNewShot }: Props) {
  const [filterCoffeeId, setFilterCoffeeId] = useState<string>('');
  const [selectedPoint, setSelectedPoint] = useState<DataPoint | null>(null);

  const data = useMemo(() => {
    const filtered = filterCoffeeId
      ? shots.filter(s => s.coffee_id === filterCoffeeId)
      : shots;

    return filtered
      .map(shot => {
        const coffee = shot.coffee || coffees.find(c => c.id === shot.coffee_id);
        if (!coffee) return null;

        const shotDate = new Date(shot.timestamp);
        const roastDate = new Date(coffee.roast_date);
        const coffeeAge = Math.floor((shotDate.getTime() - roastDate.getTime()) / (1000 * 60 * 60 * 24));
        const extractionValue = Math.round((shot.duration / shot.yield_grams) * 100) / 100;

        return { coffeeAge, extractionValue, shot } as DataPoint;
      })
      .filter((d): d is DataPoint => d !== null && d.coffeeAge >= 0);
  }, [shots, coffees, filterCoffeeId]);

  // Trendline using linear regression
  const trendData = useMemo(() => {
    if (data.length < 2) return [];
    const n = data.length;
    const sumX = data.reduce((s, d) => s + d.coffeeAge, 0);
    const sumY = data.reduce((s, d) => s + d.extractionValue, 0);
    const sumXY = data.reduce((s, d) => s + d.coffeeAge * d.extractionValue, 0);
    const sumX2 = data.reduce((s, d) => s + d.coffeeAge * d.coffeeAge, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const minX = Math.min(...data.map(d => d.coffeeAge));
    const maxX = Math.max(...data.map(d => d.coffeeAge));

    return [
      { coffeeAge: minX, trend: Math.round((slope * minX + intercept) * 100) / 100 },
      { coffeeAge: maxX, trend: Math.round((slope * maxX + intercept) * 100) / 100 },
    ];
  }, [data]);

  if (shots.length === 0) {
    return (
      <div className="analysis-page">
        <h2>Analyse</h2>
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <p>Noch keine Shots erfasst.</p>
          <button className="btn btn-primary" onClick={onNewShot}>
            Ersten Shot erfassen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="analysis-page">
      <div className="list-header">
        <h2>Analyse</h2>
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

      {data.length < 3 ? (
        <div className="empty-state">
          <p>Mindestens 3 Datenpunkte nötig für eine aussagekräftige Analyse.</p>
          <p className="text-muted">Aktuell: {data.length} Datenpunkte</p>
        </div>
      ) : (
        <>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="coffeeAge"
                  type="number"
                  name="Alter (Tage)"
                  label={{ value: 'Kaffee-Alter (Tage)', position: 'bottom', offset: 0, style: { fontSize: 12, fill: 'var(--text-muted)' } }}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  dataKey="extractionValue"
                  type="number"
                  name="Extraktionswert"
                  label={{ value: 's/g', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: 'var(--text-muted)' } }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0]?.payload as DataPoint;
                    if (!p?.shot) return null;
                    return (
                      <div className="chart-tooltip">
                        <div><strong>Alter:</strong> {p.coffeeAge} Tage</div>
                        <div><strong>Extraktionswert:</strong> {p.extractionValue.toFixed(2)} s/g</div>
                        <div><strong>Dauer:</strong> {p.shot.duration}s</div>
                        <div><strong>Yield:</strong> {p.shot.yield_grams}g</div>
                      </div>
                    );
                  }}
                />
                <Scatter
                  data={data}
                  fill="var(--accent)"
                  onClick={(entry: any) => setSelectedPoint(entry as DataPoint)}
                  cursor="pointer"
                />
                <Line
                  data={trendData}
                  dataKey="trend"
                  stroke="var(--accent-dim)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                  legendType="none"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {selectedPoint && (
            <div className="selected-point-info">
              <h4>Ausgewählter Shot</h4>
              <div className="detail-row">
                <span>Kaffee-Alter</span><span>{selectedPoint.coffeeAge} Tage</span>
              </div>
              <div className="detail-row">
                <span>Datum</span>
                <span>{new Date(selectedPoint.shot.timestamp).toLocaleDateString('de-DE')}</span>
              </div>
              <div className="detail-row">
                <span>Bezugsdauer</span><span>{selectedPoint.shot.duration} s</span>
              </div>
              <div className="detail-row">
                <span>Yield</span><span>{selectedPoint.shot.yield_grams} g</span>
              </div>
              <div className="detail-row highlight">
                <span>Extraktionswert</span><span>{selectedPoint.extractionValue.toFixed(2)} s/g</span>
              </div>
              <button className="btn btn-secondary btn-full" onClick={() => setSelectedPoint(null)} style={{ marginTop: '0.5rem' }}>
                Schließen
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
