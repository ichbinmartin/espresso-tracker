import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CoffeesPage from './CoffeesPage';
import { makeCoffee } from '../test/fixtures';

const baseProps = {
  onAdd: vi.fn().mockResolvedValue(makeCoffee()),
  onUpdate: vi.fn().mockResolvedValue(undefined),
  onDelete: vi.fn().mockResolvedValue(undefined),
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CoffeesPage', () => {
  it('shows the empty state when there are no coffees', () => {
    render(<CoffeesPage {...baseProps} coffees={[]} />);
    expect(screen.getByText('Noch keine Kaffees angelegt.')).toBeInTheDocument();
  });

  it('lists existing coffees', () => {
    const coffees = [
      makeCoffee({ id: 'c1', roastery: 'The Barn', name: 'Guji' }),
      makeCoffee({ id: 'c2', roastery: 'Bonanza', name: 'Brazil' }),
    ];
    render(<CoffeesPage {...baseProps} coffees={coffees} />);
    expect(screen.getByText('The Barn')).toBeInTheDocument();
    expect(screen.getByText('Bonanza')).toBeInTheDocument();
  });

  it('opens the modal to add a new coffee', async () => {
    render(<CoffeesPage {...baseProps} coffees={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ersten Kaffee anlegen' }));
    expect(screen.getByText('Neuer Kaffee')).toBeInTheDocument();
  });

  it('opens the modal prefilled when editing', async () => {
    const coffee = makeCoffee({ id: 'c1', roastery: 'The Barn', name: 'Guji' });
    render(<CoffeesPage {...baseProps} coffees={[coffee]} />);

    await userEvent.click(screen.getByTitle('Bearbeiten'));
    expect(screen.getByText('Kaffee bearbeiten')).toBeInTheDocument();
    expect(screen.getByLabelText('Rösterei *')).toHaveValue('The Barn');
  });

  it('deletes after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const coffee = makeCoffee({ id: 'c1' });
    render(<CoffeesPage {...baseProps} coffees={[coffee]} onDelete={onDelete} />);

    await userEvent.click(screen.getByTitle('Löschen'));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith('c1'));
  });

  it('does not delete when confirmation is dismissed', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onDelete = vi.fn();
    const coffee = makeCoffee({ id: 'c1' });
    render(<CoffeesPage {...baseProps} coffees={[coffee]} onDelete={onDelete} />);

    await userEvent.click(screen.getByTitle('Löschen'));
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('surfaces an error when deletion is rejected', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onDelete = vi.fn().mockRejectedValue(new Error('Noch Shots verknüpft'));
    const coffee = makeCoffee({ id: 'c1' });
    render(<CoffeesPage {...baseProps} coffees={[coffee]} onDelete={onDelete} />);

    await userEvent.click(screen.getByTitle('Löschen'));
    expect(await screen.findByText('Noch Shots verknüpft')).toBeInTheDocument();
  });

  it('adds a new coffee through the modal', async () => {
    const onAdd = vi.fn().mockResolvedValue(makeCoffee());
    render(<CoffeesPage {...baseProps} coffees={[]} onAdd={onAdd} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ersten Kaffee anlegen' }));
    const dialog = within(document.querySelector('.modal') as HTMLElement);
    await userEvent.type(dialog.getByLabelText('Rösterei *'), 'New Roastery');
    await userEvent.type(dialog.getByLabelText('Bezeichnung *'), 'New Bean');
    await userEvent.click(dialog.getByRole('button', { name: 'Speichern' }));

    await waitFor(() =>
      expect(onAdd).toHaveBeenCalledWith(
        expect.objectContaining({ roastery: 'New Roastery', name: 'New Bean' })
      )
    );
  });
});
