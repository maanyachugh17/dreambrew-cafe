import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { todayKey } from './game/data';
import type { ProgressData, ProgressResponse } from '../shared/api';

const emptyProgress = (): ProgressData => ({
  bestScore: 0,
  visitStreak: 0,
  lastVisitDate: null,
  unlockedDecor: false,
});

export const Splash = () => {
  const [progress, setProgress] = useState<ProgressData>(emptyProgress);
  const dateKey = todayKey();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/progress');
        if (!res.ok) return;
        const data = (await res.json()) as ProgressResponse;
        if (data.type === 'progress') setProgress(data.progress);
      } catch {
        // Splash stays usable offline / before auth.
      }
    };
    void load();
  }, []);

  return (
    <div className="splash-shell">
      <div className="splash-window" aria-hidden="true">
        <div className="splash-moon" />
        <div className="steam">
          <span />
          <span />
          <span />
        </div>
        <div className="splash-counter" />
      </div>

      <div className="splash-copy">
        <div className="daily-badge">Daily Shift · {dateKey}</div>
        <h1>Dreamlit Café</h1>
        <p>Read the mood. Pour the right late-night drink. Earn coins &amp; reputation.</p>
        <div className="splash-meta">
          <span>Best {progress.bestScore}</span>
          <span>Streak {progress.visitStreak}d</span>
          {progress.unlockedDecor && <span>Lantern ★</span>}
        </div>
        <button
          type="button"
          className="px-btn"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          Open the Café
        </button>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
