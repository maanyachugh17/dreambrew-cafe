import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CafeScene } from './components/CafeScene';
import { Hud } from './components/Hud';
import { ResultsScreen } from './components/ResultsScreen';
import {
  REWARDS,
  SEAT_ORDER,
  SHIFT_LENGTH,
  buildDailyShiftQueue,
  starRating,
  todayKey,
} from './game/data';
import type { Customer, DrinkId, GameState, SceneMotion, SeatedGuest } from './game/types';
import type { CompleteShiftResponse, ProgressData, ProgressResponse } from '../shared/api';
import './index.css';

const emptyProgress = (): ProgressData => ({
  bestScore: 0,
  visitStreak: 0,
  lastVisitDate: null,
  unlockedDecor: false,
});

const makeInitialState = (): GameState => ({
  phase: 'serving',
  customerIndex: 0,
  queue: buildDailyShiftQueue(todayKey(), SHIFT_LENGTH),
  coins: 0,
  reputation: 0,
  lastOutcome: null,
  lastDrinkId: null,
  selectedDrinkId: null,
  seated: [],
  stats: {
    customersServed: 0,
    correctOrders: 0,
    bestStreak: 0,
    currentStreak: 0,
  },
});

const seatOutgoing = (
  seated: SeatedGuest[],
  customer: Customer,
  shiftIndex: number,
  drinkId: DrinkId | null
): SeatedGuest[] => {
  const aged = seated
    .map((guest) => ({ ...guest, leaveAfter: guest.leaveAfter - 1 }))
    .filter((guest) => guest.leaveAfter > 0);

  if (!drinkId) return aged;

  const taken = new Set(aged.map((g) => g.seatId));
  const freeSeat = SEAT_ORDER.find((seat) => !taken.has(seat));
  if (!freeSeat) return aged;

  return [
    ...aged,
    {
      key: `${customer.name}-${shiftIndex}-${Date.now()}`,
      name: customer.name,
      spriteCol: customer.spriteCol,
      seatId: freeSeat,
      drinkId,
      leaveAfter: 2 + (shiftIndex % 2),
    },
  ];
};

export const App = () => {
  const [state, setState] = useState(makeInitialState);
  const [motion, setMotion] = useState<SceneMotion>('enter');
  const [progress, setProgress] = useState<ProgressData>(emptyProgress);
  const [isNewBest, setIsNewBest] = useState(false);
  const [unlockedThisShift, setUnlockedThisShift] = useState(false);
  const [savedResults, setSavedResults] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/progress');
        if (!res.ok) return;
        const data = (await res.json()) as ProgressResponse;
        if (data.type === 'progress') setProgress(data.progress);
      } catch (err) {
        console.error('Failed to load progress', err);
      }
    };
    void load();
  }, []);

  useEffect(() => {
    if (motion !== 'enter') return;
    const timer = window.setTimeout(() => setMotion('idle'), 520);
    return () => window.clearTimeout(timer);
  }, [motion, state.customerIndex]);

  useEffect(() => {
    if (state.phase !== 'results' || savedResults) return;

    const save = async () => {
      try {
        const res = await fetch('/api/progress/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            coins: state.coins,
            reputation: state.reputation,
            correctOrders: state.stats.correctOrders,
            customersServed: state.stats.customersServed,
            dateKey: todayKey(),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as CompleteShiftResponse;
        if (data.type === 'complete') {
          setProgress(data.progress);
          setIsNewBest(data.isNewBest);
          setUnlockedThisShift(data.unlockedThisShift);
        }
      } catch (err) {
        console.error('Failed to save progress', err);
      } finally {
        setSavedResults(true);
      }
    };

    void save();
  }, [state.phase, state.coins, state.reputation, state.stats, savedResults]);

  const customer = state.queue[state.customerIndex]!;

  const selectDrink = (drinkId: DrinkId) => {
    if (state.phase !== 'serving') return;
    setState((prev) => ({ ...prev, selectedDrinkId: drinkId }));
  };

  const confirmServe = () => {
    if (state.phase !== 'serving' || !state.selectedDrinkId) return;

    const drinkId = state.selectedDrinkId;
    const outcome = customer.ratings[drinkId];
    const reward = REWARDS[outcome];

    setState((prev) => {
      const correct = outcome === 'best';
      const currentStreak = correct ? prev.stats.currentStreak + 1 : 0;
      return {
        ...prev,
        phase: 'reaction',
        lastDrinkId: drinkId,
        lastOutcome: outcome,
        coins: prev.coins + reward.coins,
        reputation: prev.reputation + reward.reputation,
        stats: {
          customersServed: prev.stats.customersServed + 1,
          correctOrders: prev.stats.correctOrders + (correct ? 1 : 0),
          currentStreak,
          bestStreak: Math.max(prev.stats.bestStreak, currentStreak),
        },
      };
    });
  };

  const nextCustomer = () => {
    setState((prev) => {
      const current = prev.queue[prev.customerIndex]!;
      const seated = seatOutgoing(prev.seated, current, prev.customerIndex, prev.lastDrinkId);
      const nextIndex = prev.customerIndex + 1;
      if (nextIndex >= prev.queue.length) {
        return { ...prev, phase: 'results', seated };
      }

      return {
        ...prev,
        phase: 'serving',
        customerIndex: nextIndex,
        lastOutcome: null,
        lastDrinkId: null,
        selectedDrinkId: null,
        seated,
      };
    });
  };

  const handleAdvance = () => {
    if (state.customerIndex + 1 >= state.queue.length) {
      setMotion('leave');
      window.setTimeout(() => {
        nextCustomer();
        setMotion('idle');
      }, 420);
      return;
    }

    setMotion('leave');
    window.setTimeout(() => {
      nextCustomer();
      setMotion('enter');
    }, 420);
  };

  const playAgain = () => {
    setState(makeInitialState());
    setMotion('enter');
    setSavedResults(false);
    setIsNewBest(false);
    setUnlockedThisShift(false);
  };

  const stars = starRating(state.stats.correctOrders, state.stats.customersServed);

  return (
    <div className="game-root">
      <Hud
        coins={state.coins}
        reputation={state.reputation}
        customerIndex={state.customerIndex}
        totalCustomers={state.queue.length}
        complete={state.phase === 'results'}
      />

      {state.phase === 'results' ? (
        <ResultsScreen
          customersServed={state.stats.customersServed}
          correctOrders={state.stats.correctOrders}
          coins={state.coins}
          reputation={state.reputation}
          bestStreak={state.stats.bestStreak}
          stars={stars}
          personalBest={progress.bestScore}
          visitStreak={progress.visitStreak}
          isNewBest={isNewBest}
          unlockedDecor={progress.unlockedDecor}
          unlockedThisShift={unlockedThisShift}
          onPlayAgain={playAgain}
        />
      ) : (
        <CafeScene
          customer={customer}
          customerIndex={state.customerIndex}
          phase={state.phase}
          motion={motion}
          selectedDrinkId={state.selectedDrinkId}
          lastOutcome={state.lastOutcome}
          seated={state.seated}
          totalCustomers={state.queue.length}
          unlockedDecor={progress.unlockedDecor}
          onSelectDrink={selectDrink}
          onConfirmServe={confirmServe}
          onAdvance={handleAdvance}
        />
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
