export type InitResponse = {
  type: 'init';
  postId: string;
  count: number;
  username: string;
};

export type IncrementResponse = {
  type: 'increment';
  postId: string;
  count: number;
};

export type DecrementResponse = {
  type: 'decrement';
  postId: string;
  count: number;
};

export type ProgressData = {
  bestScore: number;
  visitStreak: number;
  lastVisitDate: string | null;
  unlockedDecor: boolean;
};

export type ProgressResponse = {
  type: 'progress';
  username: string;
  dateKey: string;
  progress: ProgressData;
};

export type CompleteShiftRequest = {
  coins: number;
  reputation: number;
  correctOrders: number;
  customersServed: number;
  dateKey: string;
};

export type CompleteShiftResponse = {
  type: 'complete';
  progress: ProgressData;
  isNewBest: boolean;
  unlockedThisShift: boolean;
};
