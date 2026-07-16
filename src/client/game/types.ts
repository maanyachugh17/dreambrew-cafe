export type DrinkId = 'espresso' | 'matcha' | 'hotChocolate' | 'strawberryMilk';
export type Outcome = 'best' | 'decent' | 'bad';
export type Phase = 'serving' | 'reaction' | 'results';
export type SceneMotion = 'idle' | 'enter' | 'leave';

export type Drink = {
  id: DrinkId;
  name: string;
  /** Filename under /assets without extension */
  sprite: string;
};

export type Customer = {
  name: string;
  mood: string;
  reactions: Record<Outcome, string>;
  ratings: Record<DrinkId, Outcome>;
  /** Column index in characters-sheet.png (16×24 frames) */
  spriteCol: number;
};

export type SeatId =
  | 't1-a'
  | 't1-b'
  | 't1-c'
  | 't1-d'
  | 't2-a'
  | 't2-b'
  | 't2-c'
  | 't2-d'
  | 't3-a'
  | 't3-b';

export type SeatedGuest = {
  key: string;
  name: string;
  spriteCol: number;
  seatId: SeatId;
  drinkId: DrinkId;
  /** Remaining served customers before this guest leaves the café. */
  leaveAfter: number;
};

export type ShiftStats = {
  customersServed: number;
  correctOrders: number;
  bestStreak: number;
  currentStreak: number;
};

export type GameState = {
  phase: Phase;
  /** Index into the randomized shift queue. */
  customerIndex: number;
  /** Prebuilt randomized customers for this shift. */
  queue: Customer[];
  coins: number;
  reputation: number;
  lastOutcome: Outcome | null;
  lastDrinkId: DrinkId | null;
  /** Selected but not yet served. */
  selectedDrinkId: DrinkId | null;
  seated: SeatedGuest[];
  stats: ShiftStats;
};
