/**
 * Oyun Aşaması 3 safety net: if the 3D part stops, a message with buttons is shown instead of an
 * empty screen (before, only the sound went on).
 */

import { Component, type ReactNode } from 'react';
import type { Problem } from '../game/problem';

/** Catches an error inside the 3D part (also a game file that cannot be loaded). */
export class SceneGuard extends Component<{ onError: (e: Error) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ProblemPanel({ problem, onRetry, onBack }: { problem: Problem; onRetry: () => void; onBack: () => void }) {
  return (
    <div className="pause problem" data-testid="problem-panel" data-kind={problem.kind} role="alertdialog" aria-modal="true" aria-labelledby="problem-title">
      <div className="pause-box">
        <h2 id="problem-title">{problem.title}</h2>
        <p className="problem-text">{problem.text}</p>
        {problem.detail && (
          <p className="problem-detail" data-testid="problem-detail">
            {problem.detail}
          </p>
        )}
        {problem.kind === 'update' ? (
          <button type="button" className="start" data-testid="button-reload" onClick={() => window.location.reload()}>
            Sayfayı yenile
          </button>
        ) : (
          <button type="button" className="start" data-testid="button-retry-low" onClick={onRetry}>
            Düşük kalitede yeniden dene
          </button>
        )}
        <button type="button" className="secondary" data-testid="button-problem-worlds" onClick={onBack}>
          Dünyalara dön
        </button>
      </div>
    </div>
  );
}
