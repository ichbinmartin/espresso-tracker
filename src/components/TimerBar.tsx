interface Props {
  elapsed: number;
  isRunning: boolean;
  onStartStop: () => void;
  formatTime: (secs: number) => string;
}

export default function TimerBar({ elapsed, isRunning, onStartStop, formatTime }: Props) {
  return (
    <div className={`timer-bar ${isRunning ? 'timer-bar--running' : ''}`}>
      <span className="timer-bar__time">{formatTime(elapsed)}</span>
      <button
        type="button"
        className={`timer-bar__btn ${isRunning ? 'timer-bar__btn--stop' : 'timer-bar__btn--start'}`}
        onClick={onStartStop}
      >
        {isRunning ? '⏹' : '▶'}
      </button>
    </div>
  );
}
