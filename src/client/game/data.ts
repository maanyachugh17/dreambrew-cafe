import { hashString, mulberry32, todayKey } from '../../shared/daily';
import type { Customer, Drink, DrinkId, Outcome, SeatId } from './types';

/** How many customers to serve before closing. */
export const SHIFT_LENGTH = 8;

export { todayKey, UNLOCK_REPUTATION_TARGET } from '../../shared/daily';

export const DRINKS: Drink[] = [
  { id: 'espresso', name: 'Espresso', sprite: 'espresso' },
  { id: 'matcha', name: 'Matcha', sprite: 'matcha' },
  { id: 'hotChocolate', name: 'Cocoa', sprite: 'hot-chocolate' },
  { id: 'strawberryMilk', name: 'Berry Milk', sprite: 'strawberry-milk' },
];

export const SEAT_ORDER: SeatId[] = [
  't1-a',
  't1-b',
  't1-d',
  't2-a',
  't2-b',
  't2-d',
  't3-a',
  't3-b',
];

type DialogueVariant = {
  mood: string;
  reactions: Record<Outcome, string>;
};

type CustomerTemplate = {
  name: string;
  spriteCol: number;
  ratings: Record<DrinkId, Outcome>;
  /** Alternate prompts — all keep the same best/decent/bad drink mapping. */
  variants: DialogueVariant[];
};

/**
 * Templates keep fixed drink ratings. Variants only change wording so the
 * best drink for each guest stays correct.
 */
export const CUSTOMER_TEMPLATES: CustomerTemplate[] = [
  {
    name: 'Alex',
    spriteCol: 0,
    ratings: {
      espresso: 'best',
      matcha: 'decent',
      hotChocolate: 'decent',
      strawberryMilk: 'bad',
    },
    variants: [
      {
        mood: 'I’ve been debugging since 3 a.m. and can barely keep my eyes open.',
        reactions: {
          best: 'The espresso hits like a debugger breakpoint. Suddenly… awake.',
          decent: 'Not espresso, but it’ll keep me upright a little longer.',
          bad: 'Sweet… but my eyelids are still compiling dreams.',
        },
      },
      {
        mood: 'My brain is buffering. I need something tiny, dark, and ruthless.',
        reactions: {
          best: 'Yep — that shot just force-quit my sleep process.',
          decent: 'Helpful… still wishing for a real wake-up punch.',
          bad: 'Too soft. I’m still loading at 3%.',
        },
      },
      {
        mood: 'If I blink again I might miss my morning standup entirely.',
        reactions: {
          best: 'Espresso acquired. Eyes: online.',
          decent: 'Okay, I’m vertical. Barely.',
          bad: 'Nope — still fighting to stay conscious.',
        },
      },
    ],
  },
  {
    name: 'Jordan',
    spriteCol: 1,
    ratings: {
      matcha: 'best',
      hotChocolate: 'decent',
      strawberryMilk: 'decent',
      espresso: 'bad',
    },
    variants: [
      {
        mood: 'I need to focus, but another strong coffee might make me shake.',
        reactions: {
          best: 'Smooth focus, zero jitters. This matcha is perfect.',
          decent: 'Gentle enough. I can still steady my thoughts.',
          bad: 'Oh no — my hands are vibrating like a refresh loop.',
        },
      },
      {
        mood: 'Big exam energy. I want alert… not vibrating out of my chair.',
        reactions: {
          best: 'Matcha nailed it. Calm brain, steady hands.',
          decent: 'Not bad — I’m focused without the panic.',
          bad: 'Too much buzz. My notes look like seismograph art.',
        },
      },
      {
        mood: 'Caffeine, yes. Heart palpitations, absolutely not.',
        reactions: {
          best: 'Perfect green focus. Thank you for reading the room.',
          decent: 'Soft landing. I can still type straight.',
          bad: 'That was a mistake. I’m vibrating in 4K.',
        },
      },
    ],
  },
  {
    name: 'Sam',
    spriteCol: 2,
    ratings: {
      hotChocolate: 'best',
      strawberryMilk: 'decent',
      matcha: 'decent',
      espresso: 'bad',
    },
    variants: [
      {
        mood: 'I didn’t get the internship I wanted.',
        reactions: {
          best: 'Warm cocoa hug. Rejection stings a little less.',
          decent: 'A soft sip of comfort. Thanks for noticing.',
          bad: 'Extra bitter tonight… kind of on-theme, I guess.',
        },
      },
      {
        mood: 'Rough day. I just want something warm that feels like a blanket.',
        reactions: {
          best: 'Cocoa therapy works. I feel a little held.',
          decent: 'Comforting enough. I’ll take the soft win.',
          bad: 'That didn’t soothe anything. Oof.',
        },
      },
      {
        mood: 'My inbox is full of “unfortunately.” Can I get emotional support in a cup?',
        reactions: {
          best: 'Hot chocolate understood the assignment.',
          decent: 'Gentle. Not perfect, but kinder than my email.',
          bad: 'Wrong vibe. Now I feel rejected by a beverage too.',
        },
      },
    ],
  },
  {
    name: 'Riley',
    spriteCol: 5,
    ratings: {
      strawberryMilk: 'best',
      hotChocolate: 'decent',
      matcha: 'decent',
      espresso: 'bad',
    },
    variants: [
      {
        mood: 'I’m celebrating something, but I don’t want everyone to know.',
        reactions: {
          best: 'Quiet pink joy in a cup. Perfect secret celebration.',
          decent: 'Cozy and subtle — my secret is still safe.',
          bad: 'A little too loud for a hush-hush win.',
        },
      },
      {
        mood: 'Tiny private victory. I need a cute drink that doesn’t announce it.',
        reactions: {
          best: 'Berry milk = stealth party mode. Love it.',
          decent: 'Soft celebration. Nobody overheard.',
          bad: 'That felt like shouting “I WON” across the café.',
        },
      },
      {
        mood: 'Smile on the inside only. Something sweet, something quiet.',
        reactions: {
          best: 'Secretly sparkling. This strawberry milk gets it.',
          decent: 'Subtle sweetness. Mission discreet.',
          bad: 'Too intense. My poker face almost cracked.',
        },
      },
    ],
  },
];

const materialize = (
  template: CustomerTemplate,
  rand: () => number = Math.random
): Customer => {
  const variant = template.variants[Math.floor(rand() * template.variants.length)]!;
  return {
    name: template.name,
    spriteCol: template.spriteCol,
    ratings: template.ratings,
    mood: variant.mood,
    reactions: variant.reactions,
  };
};

const shuffleWith = <T,>(items: T[], rand: () => number): T[] => {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
};

/** Deterministic Daily Shift queue from a UTC date key. */
export const buildDailyShiftQueue = (
  dateKey = todayKey(),
  length = SHIFT_LENGTH
): Customer[] => {
  const rand = mulberry32(hashString(`dreamlit-shift:${dateKey}`));
  const queue: Customer[] = [];
  while (queue.length < length) {
    const batch = shuffleWith(CUSTOMER_TEMPLATES, rand).map((template) =>
      materialize(template, rand)
    );
    for (const guest of batch) {
      if (queue.length >= length) break;
      queue.push(guest);
    }
  }
  return queue;
};

/** @deprecated Prefer buildDailyShiftQueue for retention; kept for local variety. */
export const buildShiftQueue = (length = SHIFT_LENGTH): Customer[] =>
  buildDailyShiftQueue(`${todayKey()}:rand:${Math.random()}`, length);

export const starRating = (correctOrders: number, served: number): 1 | 2 | 3 => {
  if (served <= 0) return 1;
  const ratio = correctOrders / served;
  if (ratio >= 0.75) return 3;
  if (ratio >= 0.45) return 2;
  return 1;
};

export const REWARDS: Record<Outcome, { coins: number; reputation: number; label: string }> = {
  best: { coins: 30, reputation: 10, label: 'Perfect pour' },
  decent: { coins: 15, reputation: 5, label: 'Decent cup' },
  bad: { coins: 5, reputation: 0, label: 'Missed the brief' },
};
