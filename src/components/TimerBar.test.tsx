import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TimerBar from './TimerBar';

const formatTime = (s: number) => `${s}s`;

describe('TimerBar', () => {
  it('renders the formatted elapsed time', () => {
    render(
      <TimerBar elapsed={12} isRunning={false} onStartStop={() => {}} formatTime={formatTime} />
    );
    expect(screen.getByText('12s')).toBeInTheDocument();
  });

  it('shows the start glyph when stopped and stop glyph when running', () => {
    const { rerender } = render(
      <TimerBar elapsed={0} isRunning={false} onStartStop={() => {}} formatTime={formatTime} />
    );
    expect(screen.getByRole('button')).toHaveTextContent('▶');

    rerender(
      <TimerBar elapsed={0} isRunning={true} onStartStop={() => {}} formatTime={formatTime} />
    );
    expect(screen.getByRole('button')).toHaveTextContent('⏹');
  });

  it('calls onStartStop when the button is clicked', async () => {
    const onStartStop = vi.fn();
    render(
      <TimerBar elapsed={0} isRunning={false} onStartStop={onStartStop} formatTime={formatTime} />
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onStartStop).toHaveBeenCalledTimes(1);
  });

  it('applies the running modifier class', () => {
    const { container } = render(
      <TimerBar elapsed={0} isRunning={true} onStartStop={() => {}} formatTime={formatTime} />
    );
    expect(container.querySelector('.timer-bar--running')).not.toBeNull();
  });
});
