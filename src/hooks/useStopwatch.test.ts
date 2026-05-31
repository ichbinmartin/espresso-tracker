import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useStopwatch } from './useStopwatch';

describe('useStopwatch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-31T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts at zero and not running', () => {
    const { result } = renderHook(() => useStopwatch());
    expect(result.current.elapsed).toBe(0);
    expect(result.current.isRunning).toBe(false);
  });

  it('counts up while running', () => {
    const { result } = renderHook(() => useStopwatch());

    act(() => result.current.start());
    expect(result.current.isRunning).toBe(true);

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.elapsed).toBe(3);
  });

  it('stop freezes the elapsed time', () => {
    const { result } = renderHook(() => useStopwatch());
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    act(() => result.current.stop());

    expect(result.current.isRunning).toBe(false);
    const frozen = result.current.elapsed;
    expect(frozen).toBe(5);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.elapsed).toBe(frozen);
  });

  it('reset clears the timer', () => {
    const { result } = renderHook(() => useStopwatch());
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    act(() => result.current.reset());

    expect(result.current.elapsed).toBe(0);
    expect(result.current.isRunning).toBe(false);
  });

  it('setTime sets a specific elapsed value', () => {
    const { result } = renderHook(() => useStopwatch());
    act(() => result.current.setTime(42));
    expect(result.current.elapsed).toBe(42);
  });

  it('start is a no-op while already running', () => {
    const { result } = renderHook(() => useStopwatch());
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    // calling start again should not reset the baseline
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.elapsed).toBe(3);
  });

  describe('formatTime', () => {
    it('formats seconds as mm:ss', () => {
      const { result } = renderHook(() => useStopwatch());
      expect(result.current.formatTime(0)).toBe('00:00');
      expect(result.current.formatTime(9)).toBe('00:09');
      expect(result.current.formatTime(65)).toBe('01:05');
      expect(result.current.formatTime(600)).toBe('10:00');
    });
  });
});
