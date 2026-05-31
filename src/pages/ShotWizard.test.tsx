import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShotWizard from './ShotWizard';
import { makeCoffee, makeShot } from '../test/fixtures';

const coffees = [makeCoffee({ id: 'c1', roastery: 'The Barn', name: 'Guji' })];

function baseProps() {
  return {
    coffees,
    onSave: vi.fn().mockResolvedValue(makeShot()),
    onAddCoffee: vi.fn().mockResolvedValue(makeCoffee()),
    onCancel: vi.fn(),
  };
}

describe('ShotWizard', () => {
  it('starts on step 1 with "Weiter" disabled until a coffee is chosen', async () => {
    render(<ShotWizard {...baseProps()} />);

    expect(screen.getByText('Kaffee auswählen')).toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Weiter' });
    expect(next).toBeDisabled();

    await userEvent.click(screen.getByText('The Barn'));
    expect(next).toBeEnabled();
  });

  it('walks through all steps and saves the assembled shot', async () => {
    const props = baseProps();
    render(<ShotWizard {...props} />);

    // Step 1 – pick a coffee
    await userEvent.click(screen.getByText('The Barn'));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));

    // Step 2 – dose & grind
    await userEvent.type(screen.getByLabelText('Dose (g) *'), '18');
    await userEvent.type(screen.getByLabelText('Mahlgrad *'), '8.5');
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));

    // Step 3 – duration (manual entry)
    await userEvent.type(screen.getByLabelText(/manuell eingeben/), '28');
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));

    // Step 4 – yield
    await userEvent.type(screen.getByLabelText('Espressomenge (g) *'), '36');
    expect(screen.getByText('1 : 2.00')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(props.onSave).toHaveBeenCalledTimes(1));
    expect(props.onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        coffee_id: 'c1',
        dose: 18,
        grind_size: 8.5,
        duration: 28,
        yield_grams: 36,
      })
    );
    await waitFor(() => expect(props.onCancel).toHaveBeenCalled());
  });

  it('prefills the form when editing an existing shot', () => {
    const editShot = makeShot({
      coffee_id: 'c1',
      dose: 20,
      grind_size: 7,
      duration: 30,
      yield_grams: 40,
    });
    render(<ShotWizard {...baseProps()} editShot={editShot} />);

    expect(screen.getByText('Shot bearbeiten')).toBeInTheDocument();
    // The coffee from the edited shot is preselected, so we can advance.
    expect(screen.getByRole('button', { name: 'Weiter' })).toBeEnabled();
  });

  it('lets the user reuse the last shot', async () => {
    const lastShot = makeShot({ coffee_id: 'c1', dose: 19, grind_size: 9, duration: 27, yield_grams: 38 });
    render(<ShotWizard {...baseProps()} lastShot={lastShot} />);

    await userEvent.click(screen.getByRole('button', { name: /Letzten Shot übernehmen/ }));
    // Coffee now selected -> can proceed to step 2 and dose is prefilled.
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByLabelText('Dose (g) *')).toHaveValue(19);
  });

  it('cancels via the close button', async () => {
    const props = baseProps();
    render(<ShotWizard {...props} />);
    await userEvent.click(screen.getByRole('button', { name: '✕' }));
    expect(props.onCancel).toHaveBeenCalled();
  });

  it('adds a new coffee from within the wizard and selects it', async () => {
    const newCoffee = makeCoffee({ id: 'cNew', roastery: 'Bonanza', name: 'Brazil' });
    const props = { ...baseProps(), onAddCoffee: vi.fn().mockResolvedValue(newCoffee) };
    render(<ShotWizard {...props} />);

    await userEvent.click(screen.getByRole('button', { name: '+ Neuer Kaffee' }));
    const dialog = within(document.querySelector('.modal') as HTMLElement);
    await userEvent.type(dialog.getByLabelText('Rösterei *'), 'Bonanza');
    await userEvent.type(dialog.getByLabelText('Bezeichnung *'), 'Brazil');
    await userEvent.click(dialog.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(props.onAddCoffee).toHaveBeenCalled());
    // Newly added coffee becomes the selection -> can advance.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Weiter' })).toBeEnabled());
  });
});
