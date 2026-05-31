import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShotDetail from './ShotDetail';
import { makeCoffee, makeShot } from '../test/fixtures';

const baseProps = {
  onBack: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn().mockResolvedValue(undefined),
};

describe('ShotDetail', () => {
  it('renders the coffee and extraction details', () => {
    const coffee = makeCoffee({ id: 'c1', roastery: 'The Barn', name: 'Guji', variety: 'Heirloom' });
    const shot = makeShot({ coffee_id: 'c1', coffee, grind_size: 8.5, dose: 18, duration: 28, yield_grams: 36, brew_ratio: 2 });

    render(<ShotDetail {...baseProps} shot={shot} coffees={[coffee]} />);

    expect(screen.getByText('The Barn')).toBeInTheDocument();
    expect(screen.getByText('Guji')).toBeInTheDocument();
    expect(screen.getByText('Heirloom')).toBeInTheDocument();
    expect(screen.getByText('1 : 2.00')).toBeInTheDocument();
  });

  it('shows a fallback when the coffee cannot be found', () => {
    const shot = makeShot({ coffee_id: 'gone', coffee: undefined });
    render(<ShotDetail {...baseProps} shot={shot} coffees={[]} />);
    expect(screen.getByText('Kaffee nicht gefunden')).toBeInTheDocument();
  });

  it('calls onEdit with the shot', async () => {
    const onEdit = vi.fn();
    const coffee = makeCoffee({ id: 'c1' });
    const shot = makeShot({ coffee_id: 'c1', coffee });
    render(<ShotDetail {...baseProps} shot={shot} coffees={[coffee]} onEdit={onEdit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Bearbeiten' }));
    expect(onEdit).toHaveBeenCalledWith(shot);
  });

  it('requires confirmation before deleting', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const onBack = vi.fn();
    const coffee = makeCoffee({ id: 'c1' });
    const shot = makeShot({ id: 's1', coffee_id: 'c1', coffee });
    render(<ShotDetail {...baseProps} shot={shot} coffees={[coffee]} onDelete={onDelete} onBack={onBack} />);

    // First click reveals the confirmation, does not delete.
    await userEvent.click(screen.getByRole('button', { name: 'Löschen' }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('Shot wirklich löschen?')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Endgültig löschen' }));
    expect(onDelete).toHaveBeenCalledWith('s1');
  });

  it('can cancel the delete confirmation', async () => {
    const onDelete = vi.fn();
    const coffee = makeCoffee({ id: 'c1' });
    const shot = makeShot({ coffee_id: 'c1', coffee });
    render(<ShotDetail {...baseProps} shot={shot} coffees={[coffee]} onDelete={onDelete} />);

    await userEvent.click(screen.getByRole('button', { name: 'Löschen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));

    expect(screen.queryByText('Shot wirklich löschen?')).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
