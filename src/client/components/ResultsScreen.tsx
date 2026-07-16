type ResultsScreenProps = {
  customersServed: number;
  correctOrders: number;
  coins: number;
  reputation: number;
  bestStreak: number;
  stars: 1 | 2 | 3;
  personalBest: number;
  visitStreak: number;
  isNewBest: boolean;
  unlockedDecor: boolean;
  unlockedThisShift: boolean;
  onPlayAgain: () => void;
};

export const ResultsScreen = ({
  customersServed,
  correctOrders,
  coins,
  reputation,
  bestStreak,
  stars,
  personalBest,
  visitStreak,
  isNewBest,
  unlockedDecor,
  unlockedThisShift,
  onPlayAgain,
}: ResultsScreenProps) => (
  <div className="px-results">
    <div className="px-results-panel">
      <div className="px-results-title">SHIFT CLEAR</div>
      <div className="px-stars" aria-label={`${stars} star rating`}>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`px-star${n <= stars ? ' on' : ''}`}>
            ★
          </span>
        ))}
      </div>
      <p>Daily shift complete. The café lights dim soft and quiet.</p>

      <div className="px-results-grid">
        <div>
          <strong>{customersServed}</strong>
          <span>Served</span>
        </div>
        <div>
          <strong>{correctOrders}</strong>
          <span>Correct</span>
        </div>
        <div>
          <strong>{coins}</strong>
          <span>Coins</span>
        </div>
        <div>
          <strong>{reputation}</strong>
          <span>Rep</span>
        </div>
        <div>
          <strong>{bestStreak}</strong>
          <span>Best streak</span>
        </div>
        <div>
          <strong>{personalBest}</strong>
          <span>Personal best</span>
        </div>
      </div>

      {isNewBest && <p className="px-results-note">New personal best!</p>}
      {unlockedThisShift && (
        <p className="px-results-note">Unlocked: Moon Lantern décor</p>
      )}
      {unlockedDecor && !unlockedThisShift && (
        <p className="px-results-note soft">Moon Lantern décor active</p>
      )}
      <p className="px-results-note soft">Day streak: {visitStreak}</p>
      <p className="px-results-tomorrow">Come back tomorrow for a new shift</p>

      <button type="button" className="px-btn" onClick={onPlayAgain}>
        Play Again
      </button>
    </div>
  </div>
);
