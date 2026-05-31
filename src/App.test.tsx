import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('./hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('./hooks/useCoffees', () => ({ useCoffees: vi.fn() }));
vi.mock('./hooks/useShots', () => ({ useShots: vi.fn() }));
vi.mock('./lib/offline', () => ({
  syncPendingOperations: vi.fn().mockResolvedValue(undefined),
  getPendingOperations: vi.fn().mockResolvedValue([]),
}));

import App from './App';
import { useAuth } from './hooks/useAuth';
import { useCoffees } from './hooks/useCoffees';
import { useShots } from './hooks/useShots';

const mockedAuth = vi.mocked(useAuth);
const mockedCoffees = vi.mocked(useCoffees);
const mockedShots = vi.mocked(useShots);

function authValue(overrides = {}) {
  return {
    user: null,
    session: null,
    loading: false,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn().mockResolvedValue(undefined),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useAuth>;
}

beforeEach(() => {
  mockedCoffees.mockReturnValue({
    coffees: [],
    loading: false,
    fetchCoffees: vi.fn().mockResolvedValue(undefined),
    addCoffee: vi.fn(),
    updateCoffee: vi.fn(),
    deleteCoffee: vi.fn(),
  } as unknown as ReturnType<typeof useCoffees>);

  mockedShots.mockReturnValue({
    shots: [],
    loading: false,
    fetchShots: vi.fn().mockResolvedValue(undefined),
    addShot: vi.fn(),
    updateShot: vi.fn(),
    deleteShot: vi.fn(),
  } as unknown as ReturnType<typeof useShots>);
});

describe('App', () => {
  it('shows the loading screen while auth is resolving', () => {
    mockedAuth.mockReturnValue(authValue({ loading: true }));
    render(<App />);
    expect(screen.getByText('Laden...')).toBeInTheDocument();
  });

  it('renders the auth page when signed out', () => {
    mockedAuth.mockReturnValue(authValue({ user: null, loading: false }));
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Espresso Tracker' })).toBeInTheDocument();
  });

  it('renders the shot list and bottom nav when signed in', async () => {
    mockedAuth.mockReturnValue(authValue({ user: { id: 'user-1' }, loading: false }));
    render(<App />);

    expect(await screen.findByRole('button', { name: /Shots/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Analyse/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kaffees/ })).toBeInTheDocument();
  });

  it('navigates to the coffees tab', async () => {
    mockedAuth.mockReturnValue(authValue({ user: { id: 'user-1' }, loading: false }));
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /Kaffees/ }));
    expect(screen.getByText('Noch keine Kaffees angelegt.')).toBeInTheDocument();
  });

  it('signs out via the logout button', async () => {
    const signOut = vi.fn().mockResolvedValue(undefined);
    mockedAuth.mockReturnValue(authValue({ user: { id: 'user-1' }, loading: false, signOut }));
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /Logout/ }));
    expect(signOut).toHaveBeenCalled();
  });
});
