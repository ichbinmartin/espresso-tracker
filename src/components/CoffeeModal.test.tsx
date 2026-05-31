import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CoffeeModal from './CoffeeModal';
import { makeCoffee } from '../test/fixtures';

describe('CoffeeModal', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <CoffeeModal open={false} onClose={() => {}} onSave={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the "new coffee" title and empty fields when adding', () => {
    render(<CoffeeModal open onClose={() => {}} onSave={vi.fn()} />);
    expect(screen.getByText('Neuer Kaffee')).toBeInTheDocument();
    expect(screen.getByLabelText('Rösterei *')).toHaveValue('');
  });

  it('prefills fields and shows the edit title when editing', () => {
    const coffee = makeCoffee({ roastery: 'Bonanza', name: 'Brazil', variety: 'Bourbon' });
    render(<CoffeeModal open onClose={() => {}} onSave={vi.fn()} initialData={coffee} />);

    expect(screen.getByText('Kaffee bearbeiten')).toBeInTheDocument();
    expect(screen.getByLabelText('Rösterei *')).toHaveValue('Bonanza');
    expect(screen.getByLabelText('Bezeichnung *')).toHaveValue('Brazil');
    expect(screen.getByLabelText('Varietät')).toHaveValue('Bourbon');
  });

  it('submits the form data and closes on success', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<CoffeeModal open onClose={onClose} onSave={onSave} />);

    await userEvent.type(screen.getByLabelText('Rösterei *'), 'The Barn');
    await userEvent.type(screen.getByLabelText('Bezeichnung *'), 'Ethiopia');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ roastery: 'The Barn', name: 'Ethiopia' })
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('displays an error and stays open when saving fails', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Speichern fehlgeschlagen'));
    const onClose = vi.fn();
    render(<CoffeeModal open onClose={onClose} onSave={onSave} />);

    await userEvent.type(screen.getByLabelText('Rösterei *'), 'X');
    await userEvent.type(screen.getByLabelText('Bezeichnung *'), 'Y');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));

    expect(await screen.findByText('Speichern fehlgeschlagen')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes via the cancel button', async () => {
    const onClose = vi.fn();
    render(<CoffeeModal open onClose={onClose} onSave={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
    expect(onClose).toHaveBeenCalled();
  });
});
