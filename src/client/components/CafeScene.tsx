import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { CustomerSprite } from './CustomerSprite';
import { DrinkItem } from './DrinkItem';
import { SpeechBubble } from './SpeechBubble';
import { DRINKS, REWARDS } from '../game/data';
import { decoSrc, drinkSrc } from '../game/sprites';
import type { CharFacing } from '../game/sprites';
import type { Customer, DrinkId, Outcome, SceneMotion, SeatedGuest } from '../game/types';

type CafeSceneProps = {
  customer: Customer;
  customerIndex: number;
  phase: 'serving' | 'reaction';
  motion: SceneMotion;
  selectedDrinkId: DrinkId | null;
  lastOutcome: Outcome | null;
  seated: SeatedGuest[];
  totalCustomers: number;
  unlockedDecor: boolean;
  onSelectDrink: (id: DrinkId) => void;
  onConfirmServe: () => void;
  onAdvance: () => void;
};

type GuestPos = { x: number; y: number };
type PadDir = 'up' | 'down' | 'left' | 'right';

const MOVE_SPEED = 96;
const START_POS: GuestPos = { x: 0, y: 28 };
const BASE_BOUNDS = { minX: -120, maxX: 120, minY: 0 };

const MOVE_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
]);

const PAD_TO_CODE: Record<PadDir, string> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const CafeScene = ({
  customer,
  customerIndex,
  phase,
  motion,
  selectedDrinkId,
  lastOutcome,
  seated,
  totalCustomers,
  unlockedDecor,
  onSelectDrink,
  onConfirmServe,
  onAdvance,
}: CafeSceneProps) => {
  const [pos, setPos] = useState<GuestPos>(START_POS);
  const [moveFacing, setMoveFacing] = useState<CharFacing>('front');
  const [moving, setMoving] = useState(false);
  const [faceLeft, setFaceLeft] = useState(false);
  const [maxY, setMaxY] = useState(280);
  const [walkTarget, setWalkTarget] = useState<GuestPos | null>(null);
  const keysRef = useRef(new Set<string>());
  const posRef = useRef(pos);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);

  posRef.current = pos;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dreamlit-noscroll');
    return () => root.classList.remove('dreamlit-noscroll');
  }, []);

  useEffect(() => {
    const measure = () => {
      const lane = laneRef.current;
      if (!lane) return;
      const nextMax = Math.max(120, lane.clientHeight - 8);
      setMaxY(nextMax);
      setPos((prev) => ({
        ...prev,
        y: Math.min(prev.y, nextMax),
      }));
    };
    measure();
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    el.style.setProperty('--guest-x', `${pos.x}px`);
    el.style.setProperty('--guest-y', `${pos.y}px`);
  }, [pos]);

  useEffect(() => {
    setPos(START_POS);
    setMoveFacing('front');
    setMoving(false);
    setFaceLeft(false);
    setWalkTarget(null);
    keysRef.current.clear();
  }, [customerIndex]);

  useEffect(() => {
    const canWalk = motion === 'idle' || motion === 'enter';

    const syncKey = (code: string, down: boolean) => {
      if (!MOVE_CODES.has(code)) return false;
      if (down) keysRef.current.add(code);
      else keysRef.current.delete(code);
      return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!canWalk) return;
      if (e.repeat) return;
      if (syncKey(e.code, true)) {
        e.preventDefault();
        setWalkTarget(null);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (syncKey(e.code, false)) e.preventDefault();
    };

    const tick = (ts: number) => {
      rafRef.current = requestAnimationFrame(tick);
      if (!canWalk) {
        setMoving(false);
        lastTsRef.current = ts;
        return;
      }

      const dt = lastTsRef.current ? Math.min(0.05, (ts - lastTsRef.current) / 1000) : 0;
      lastTsRef.current = ts;

      const keys = keysRef.current;
      let dx = 0;
      let dy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;

      if (dx === 0 && dy === 0 && walkTarget) {
        const tx = walkTarget.x - posRef.current.x;
        const ty = walkTarget.y - posRef.current.y;
        const dist = Math.hypot(tx, ty);
        if (dist < 4) {
          setWalkTarget(null);
          setMoving(false);
          return;
        }
        dx = tx / dist;
        dy = ty / dist;
      }

      if (dx === 0 && dy === 0) {
        setMoving(false);
        return;
      }

      if (dx < 0) setFaceLeft(true);
      else if (dx > 0) setFaceLeft(false);

      const len = Math.hypot(dx, dy) || 1;
      const step = MOVE_SPEED * dt;
      const next = {
        x: clamp(posRef.current.x + (dx / len) * step, BASE_BOUNDS.minX, BASE_BOUNDS.maxX),
        y: clamp(posRef.current.y + (dy / len) * step, BASE_BOUNDS.minY, maxY),
      };

      if (Math.abs(dx) >= Math.abs(dy)) setMoveFacing('side');
      else setMoveFacing(dy < 0 ? 'back' : 'front');

      setMoving(true);
      setPos(next);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cancelAnimationFrame(rafRef.current);
      keysRef.current.clear();
    };
  }, [motion, customerIndex, maxY, walkTarget]);

  const setPad = (dir: PadDir, down: boolean) => {
    const code = PAD_TO_CODE[dir];
    if (down) {
      keysRef.current.add(code);
      setWalkTarget(null);
    } else {
      keysRef.current.delete(code);
    }
  };

  const onLanePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (motion === 'leave' || phase !== 'serving') return;
    if ((e.target as HTMLElement).closest('button, .counter-block, .mobile-pad, .advance-row')) {
      return;
    }
    const lane = laneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    const x = clamp(e.clientX - rect.left - rect.width / 2, BASE_BOUNDS.minX, BASE_BOUNDS.maxX);
    const y = clamp(e.clientY - rect.top, BASE_BOUNDS.minY, maxY);
    setWalkTarget({ x, y });
  };

  const walking = motion === 'enter' || motion === 'leave' || moving;
  const facing = motion === 'enter' || motion === 'leave' ? 'side' : moveFacing;
  const pose = walking ? 'walk' : 'idle';
  const spriteFlip = motion === 'leave' || (moveFacing === 'side' && faceLeft);

  const bubbleText =
    phase === 'reaction' && lastOutcome ? customer.reactions[lastOutcome] : customer.mood;
  const bubbleLabel =
    phase === 'reaction' && lastOutcome ? REWARDS[lastOutcome].label : undefined;

  const selectedDrink = DRINKS.find((d) => d.id === selectedDrinkId);

  return (
    <div className={`cafe-map motion-${motion}`} ref={mapRef}>
      <div className="cafe-floor" aria-hidden="true">
        <div className="rug rug-a" />
        <div className="rug rug-b" />

        <div className="wall-band">
          <div className="wall-sign">DREAMLIT</div>
          <div className="night-window">
            <span className="moon-px" />
            <span className="star-px a" />
            <span className="star-px b" />
          </div>
          {unlockedDecor && <div className="unlock-lantern" title="Moon Lantern" />}
          <div className="menu-board-px">
            <span>MENU</span>
            <span>espresso</span>
            <span>matcha</span>
            <span>cocoa</span>
            <span>berry</span>
          </div>
        </div>

        <div className="shelf-row">
          <img className="pixel-sprite deco" src={decoSrc('deco-milk')} alt="" draggable={false} />
          <img className="pixel-sprite deco" src={decoSrc('deco-bean')} alt="" draggable={false} />
          <img
            className="pixel-sprite deco"
            src={decoSrc('deco-croissant')}
            alt=""
            draggable={false}
          />
        </div>

        <div className="plant-px p1" />
        <div className="plant-px p2" />
        <div className="lamp-px l1" />
        <div className="lamp-px l2" />

        <div className="table-set t1">
          <div className="table-px" />
          <div className="chair-px c-a" />
          <div className="chair-px c-b" />
          <div className="chair-px c-c" />
          <div className="chair-px c-d" />
        </div>
        <div className="table-set t2">
          <div className="table-px" />
          <div className="chair-px c-a" />
          <div className="chair-px c-b" />
          <div className="chair-px c-c" />
          <div className="chair-px c-d" />
          <img
            className="pixel-sprite deco tiny"
            src={decoSrc('deco-cookie')}
            alt=""
            draggable={false}
          />
        </div>
        <div className="table-set t3">
          <div className="table-px" />
          <div className="chair-px c-a" />
          <div className="chair-px c-b" />
        </div>
      </div>

      <div className="seated-layer" aria-hidden="true">
        {seated.map((guest) => {
          const drink = DRINKS.find((d) => d.id === guest.drinkId);
          return (
            <div key={guest.key} className={`seated-guest seat-${guest.seatId}`}>
              <CustomerSprite
                spriteCol={guest.spriteCol}
                name={guest.name}
                facing="front"
                pose="idle"
                motionClass="seated"
                showName={false}
              />
              {drink && (
                <img
                  className="pixel-sprite seated-drink"
                  src={drinkSrc(drink.sprite)}
                  alt=""
                  draggable={false}
                />
              )}
            </div>
          );
        })}
      </div>

      <div
        className={`guest-lane ${motion}`}
        ref={laneRef}
        onPointerDown={onLanePointer}
      >
        <div
          className="guest-actor"
          style={{
            transform: `translate(calc(-50% + ${pos.x}px), ${pos.y}px)`,
          }}
        >
          <div className="speech-anchor">
            <SpeechBubble
              key={`${customerIndex}-${phase}`}
              text={bubbleText}
              speaker={customer.name}
              tone={phase === 'reaction' ? 'reaction' : 'mood'}
              label={bubbleLabel}
            />
          </div>
          <CustomerSprite
            spriteCol={customer.spriteCol}
            name={customer.name}
            facing={facing}
            pose={pose}
            flip={spriteFlip}
            outcome={phase === 'reaction' ? lastOutcome : null}
            motionClass={motion}
            showName={false}
          />
          {phase === 'reaction' && lastOutcome && (
            <div className="float-bits" aria-hidden="true">
              <span className="float-pop">+{REWARDS[lastOutcome].coins} coins</span>
              {REWARDS[lastOutcome].reputation > 0 && (
                <span className="rep float-pop">
                  +{REWARDS[lastOutcome].reputation} rep
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="hint-bar desktop-only" aria-hidden="true">
        ←↑↓→ / WASD · tap a drink · Serve
      </div>

      <div className="counter-block">
        <div className="counter-surface">
          <div className="counter-drinks">
            {DRINKS.map((drink) => {
              const selected = selectedDrinkId === drink.id;
              const locked = phase !== 'serving';
              return (
                <DrinkItem
                  key={drink.id}
                  drink={drink}
                  selected={selected}
                  dimmed={locked && !selected}
                  disabled={locked}
                  onSelect={() => onSelectDrink(drink.id)}
                />
              );
            })}
          </div>
          <img
            className="pixel-sprite deco prep"
            src={decoSrc('deco-muffin')}
            alt=""
            draggable={false}
          />
        </div>
        <div className="counter-front" />
      </div>

      {phase === 'serving' && selectedDrink && (
        <div className="advance-row confirm-row">
          <button type="button" className="px-btn" onClick={onConfirmServe}>
            Serve {selectedDrink.name}
          </button>
        </div>
      )}

      {phase === 'reaction' && motion !== 'leave' && (
        <div className="advance-row">
          <button type="button" className="px-btn" onClick={onAdvance}>
            {customerIndex + 1 >= totalCustomers ? 'See Results' : 'Next Customer'}
          </button>
        </div>
      )}

      <div className="mobile-pad" aria-label="Movement pad">
        <button
          type="button"
          className="pad-btn pad-up"
          onPointerDown={(e) => {
            e.preventDefault();
            setPad('up', true);
          }}
          onPointerUp={() => setPad('up', false)}
          onPointerLeave={() => setPad('up', false)}
          onPointerCancel={() => setPad('up', false)}
        >
          ▲
        </button>
        <div className="pad-mid">
          <button
            type="button"
            className="pad-btn"
            onPointerDown={(e) => {
              e.preventDefault();
              setPad('left', true);
            }}
            onPointerUp={() => setPad('left', false)}
            onPointerLeave={() => setPad('left', false)}
            onPointerCancel={() => setPad('left', false)}
          >
            ◀
          </button>
          <button
            type="button"
            className="pad-btn"
            onPointerDown={(e) => {
              e.preventDefault();
              setPad('right', true);
            }}
            onPointerUp={() => setPad('right', false)}
            onPointerLeave={() => setPad('right', false)}
            onPointerCancel={() => setPad('right', false)}
          >
            ▶
          </button>
        </div>
        <button
          type="button"
          className="pad-btn pad-down"
          onPointerDown={(e) => {
            e.preventDefault();
            setPad('down', true);
          }}
          onPointerUp={() => setPad('down', false)}
          onPointerLeave={() => setPad('down', false)}
          onPointerCancel={() => setPad('down', false)}
        >
          ▼
        </button>
      </div>
    </div>
  );
};
