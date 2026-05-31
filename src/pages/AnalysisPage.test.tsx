import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AnalysisPage from './AnalysisPage';
import { makeCoffee, makeShot } from '../test/fixtures';

const coffee = makeCoffee({ id: 'c1', roast_date: '2026-05-01' });

function shotAged(days: number, extra = {}) {
  const ts = new Date(Date.UTC(2026, 4, 1 + days)).toISOString();
  return makeShot({ coffee_id: 'c1', coffee, timestamp: ts, ...extra });
}

describe('AnalysisPage', () => {
  it('shows an empty state with no shots', async () => {
    const onNewShot = vi.fn();
    render(<AnalysisPage shots={[]} coffees={[coffee]} onNewShot={onNewShot} />);

    expect(screen.getByText('Noch keine Shots erfasst.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ersten Shot erfassen' }));
    expect(onNewShot).toHaveBeenCalled();
  });

  it('prompts for more data when there are fewer than 3 data points', () => {
    render(
      <AnalysisPage shots={[shotAged(2), shotAged(4)]} coffees={[coffee]} onNewShot={vi.fn()} />
    );

    expect(
      screen.getByText('Mindestens 3 Datenpunkte nötig für eine aussagekräftige Analyse.')
    ).toBeInTheDocument();
    expect(screen.getByText('Aktuell: 2 Datenpunkte')).toBeInTheDocument();
  });

  it('renders the chart once there are at least 3 data points', () => {
    const { container } = render(
      <AnalysisPage
        shots={[shotAged(1), shotAged(3), shotAged(6), shotAged(9)]}
        coffees={[coffee]}
        onNewShot={vi.fn()}
      />
    );

    expect(
      screen.queryByText('Mindestens 3 Datenpunkte nötig für eine aussagekräftige Analyse.')
    ).not.toBeInTheDocument();
    expect(container.querySelector('.chart-container')).not.toBeNull();
  });

  it('offers a coffee filter', () => {
    render(
      <AnalysisPage shots={[shotAged(1), shotAged(3), shotAged(6)]} coffees={[coffee]} onNewShot={vi.fn()} />
    );
    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    expect(within(select).getByText('Alle Kaffees')).toBeInTheDocument();
  });
});
