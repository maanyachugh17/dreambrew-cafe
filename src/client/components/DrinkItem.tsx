import { drinkSrc } from '../game/sprites';
import type { Drink } from '../game/types';

type DrinkItemProps = {
  drink: Drink;
  selected: boolean;
  dimmed: boolean;
  disabled: boolean;
  onSelect: () => void;
};

export const DrinkItem = ({ drink, selected, dimmed, disabled, onSelect }: DrinkItemProps) => (
  <button
    type="button"
    className={`drink-item${selected ? ' selected serving' : ''}${dimmed ? ' dimmed' : ''}`}
    onClick={onSelect}
    disabled={disabled}
    aria-label={drink.name}
  >
    <span className="drink-hit">
      <img
        className="pixel-sprite drink-sprite"
        src={drinkSrc(drink.sprite)}
        alt=""
        draggable={false}
      />
    </span>
    <span className="drink-caption">{drink.name}</span>
  </button>
);
