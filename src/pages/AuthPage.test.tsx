import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthPage from './AuthPage';

function renderAuth(overrides = {}) {
  const props = {
    onSignIn: vi.fn().mockResolvedValue(undefined),
    onSignUp: vi.fn().mockResolvedValue(undefined),
    onResetPassword: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(<AuthPage {...props} />);
  return props;
}

describe('AuthPage', () => {
  it('starts in login mode', () => {
    renderAuth();
    expect(screen.getByRole('button', { name: 'Einloggen' })).toBeInTheDocument();
    expect(screen.getByLabelText('Passwort')).toBeInTheDocument();
  });

  it('signs in with the entered credentials', async () => {
    const { onSignIn } = renderAuth();
    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Einloggen' }));

    await waitFor(() => expect(onSignIn).toHaveBeenCalledWith('a@b.de', 'secret123'));
  });

  it('switches to register mode and hides the password field in reset mode', async () => {
    renderAuth();
    await userEvent.click(screen.getByRole('button', { name: /Registrieren/ }));
    expect(screen.getByRole('button', { name: 'Registrieren' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Bereits ein Konto/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Passwort vergessen?' }));

    expect(screen.queryByLabelText('Passwort')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Link senden' })).toBeInTheDocument();
  });

  it('shows a confirmation message after registering', async () => {
    renderAuth();
    await userEvent.click(screen.getByRole('button', { name: /Registrieren/ }));
    await userEvent.type(screen.getByLabelText('E-Mail'), 'new@user.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Registrieren' }));

    expect(await screen.findByText(/Registrierung erfolgreich/)).toBeInTheDocument();
  });

  it('requests a password reset link', async () => {
    const { onResetPassword } = renderAuth();
    await userEvent.click(screen.getByRole('button', { name: 'Passwort vergessen?' }));
    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.click(screen.getByRole('button', { name: 'Link senden' }));

    await waitFor(() => expect(onResetPassword).toHaveBeenCalledWith('a@b.de'));
    expect(await screen.findByText(/Reset-Link wurde an deine E-Mail gesendet/)).toBeInTheDocument();
  });

  it('surfaces an error message when sign in fails', async () => {
    renderAuth({ onSignIn: vi.fn().mockRejectedValue(new Error('Invalid login')) });
    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'wrongpass');
    await userEvent.click(screen.getByRole('button', { name: 'Einloggen' }));

    expect(await screen.findByText('Invalid login')).toBeInTheDocument();
  });
});
