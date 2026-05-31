import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShotList from './ShotList';
import { makeCoffee, makeShot } from '../test/fixtures';

const baseProps = {
  loading: false,
  onRefresh: vi.fn().mockResolvedValue(undefined),
  onSelect: vi.fn(),
  onNewShot: vi.fn(),
};

// The coffee filter <select> repeats each "roastery – name" label, so card
// assertions are scoped to the rendered shot cards.
function shotCards(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.shot-card'));
}

describe('ShotList', () => {
  it('shows a loading state', () => {
    render(<ShotList {...baseProps} shots={[]} coffees={[]} loading />);
    expect(screen.getByText('Laden...')).toBeInTheDocument();
  });

  it('shows the empty state and triggers new shot', async () => {
    const onNewShot = vi.fn();
    render(<ShotList {...baseProps} shots={[]} coffees={[]} onNewShot={onNewShot} />);

    expect(screen.getByText('Noch keine Shots erfasst.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ersten Shot erfassen' }));
    expect(onNewShot).toHaveBeenCalled();
  });

  it('renders shot cards with coffee name, ratio and details', () => {
    const coffee = makeCoffee({ id: 'c1', roastery: 'The Barn', name: 'Guji' });
    const shot = makeShot({ id: 's1', coffee_id: 'c1', brew_ratio: 2.0, dose: 18, yield_grams: 36, duration: 28 });

    const { container } = render(<ShotList {...baseProps} shots={[shot]} coffees={[coffee]} />);
    const card = within(shotCards(container)[0]);

    expect(card.getByText('The Barn – Guji')).toBeInTheDocument();
    expect(card.getByText('1:2.00')).toBeInTheDocument();
    expect(card.getByText('18g → 36g')).toBeInTheDocument();
    expect(card.getByText('28s')).toBeInTheDocument();
  });

  it('falls back to "Unbekannt" when the coffee is missing', () => {
    const shot = makeShot({ id: 's1', coffee_id: 'gone', coffee: undefined });
    const { container } = render(<ShotList {...baseProps} shots={[shot]} coffees={[]} />);
    expect(within(shotCards(container)[0]).getByText('Unbekannt')).toBeInTheDocument();
  });

  it('selects a shot when its card is clicked', async () => {
    const onSelect = vi.fn();
    const coffee = makeCoffee({ id: 'c1' });
    const shot = makeShot({ id: 's1', coffee_id: 'c1' });
    const { container } = render(
      <ShotList {...baseProps} shots={[shot]} coffees={[coffee]} onSelect={onSelect} />
    );

    await userEvent.click(shotCards(container)[0]);
    expect(onSelect).toHaveBeenCalledWith(shot);
  });

  it('filters the list by coffee', async () => {
    const c1 = makeCoffee({ id: 'c1', roastery: 'Barn', name: 'A' });
    const c2 = makeCoffee({ id: 'c2', roastery: 'Bonanza', name: 'B' });
    const s1 = makeShot({ id: 's1', coffee_id: 'c1' });
    const s2 = makeShot({ id: 's2', coffee_id: 'c2' });

    const { container } = render(
      <ShotList {...baseProps} shots={[s1, s2]} coffees={[c1, c2]} />
    );

    expect(shotCards(container)).toHaveLength(2);

    await userEvent.selectOptions(screen.getByRole('combobox'), 'c1');

    const cards = shotCards(container);
    expect(cards).toHaveLength(1);
    expect(within(cards[0]).getByText('Barn – A')).toBeInTheDocument();
  });
});
