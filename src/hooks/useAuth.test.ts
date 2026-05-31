import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

vi.mock('../lib/supabase');

import { useAuth } from './useAuth';
import { resetSupabaseMock, supabaseMock } from '../lib/supabase';

beforeEach(() => {
  resetSupabaseMock();
});

describe('useAuth', () => {
  it('initialises with no session and finishes loading', async () => {
    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
    expect(supabaseMock.auth.getSession).toHaveBeenCalled();
    expect(supabaseMock.auth.onAuthStateChange).toHaveBeenCalled();
  });

  it('hydrates the user from an existing session', async () => {
    const session = { user: { id: 'user-1', email: 'a@b.de' } };
    supabaseMock.auth.getSession.mockResolvedValueOnce({ data: { session }, error: null });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.user).toEqual(session.user));
    expect(result.current.session).toEqual(session);
  });

  it('unsubscribes from auth changes on unmount', async () => {
    const { unmount } = renderHook(() => useAuth());
    await waitFor(() => expect(supabaseMock.auth.onAuthStateChange).toHaveBeenCalled());
    unmount();
    expect(supabaseMock.subscription.unsubscribe).toHaveBeenCalled();
  });

  it('signs up via supabase', async () => {
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.signUp('a@b.de', 'secret123');
    });
    expect(supabaseMock.auth.signUp).toHaveBeenCalledWith({
      email: 'a@b.de',
      password: 'secret123',
    });
  });

  it('signs in via supabase', async () => {
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.signIn('a@b.de', 'secret123');
    });
    expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@b.de',
      password: 'secret123',
    });
  });

  it('signs out via supabase', async () => {
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.signOut();
    });
    expect(supabaseMock.auth.signOut).toHaveBeenCalled();
  });

  it('propagates errors from sign in', async () => {
    supabaseMock.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login' },
    });

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await expect(result.current.signIn('a@b.de', 'nope')).rejects.toMatchObject({
      message: 'Invalid login',
    });
  });

  it('requests a password reset with a redirect URL', async () => {
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.resetPassword('a@b.de');
    });
    expect(supabaseMock.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'a@b.de',
      expect.objectContaining({ redirectTo: expect.stringContaining('/reset-password') })
    );
  });

  it('updates the password', async () => {
    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.updatePassword('newsecret');
    });
    expect(supabaseMock.auth.updateUser).toHaveBeenCalledWith({ password: 'newsecret' });
  });
});
