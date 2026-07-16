import type { CharFacing, CharPose } from '../game/sprites';
import {
  CHAR_FRAME_H,
  CHAR_FRAME_W,
  CHAR_SHEET,
  charFrameRow,
  charSheetPosition,
} from '../game/sprites';
import type { Outcome } from '../game/types';

type CustomerSpriteProps = {
  spriteCol: number;
  name: string;
  facing?: CharFacing;
  pose?: CharPose;
  flip?: boolean;
  outcome?: Outcome | null;
  motionClass?: string;
  showName?: boolean;
};

export const CustomerSprite = ({
  spriteCol,
  name,
  facing = 'front',
  pose = 'idle',
  flip = false,
  outcome = null,
  motionClass = '',
  showName = true,
}: CustomerSpriteProps) => {
  const row = charFrameRow(facing, pose);
  const reaction =
    outcome === 'best' ? '♥' : outcome === 'decent' ? '…' : outcome === 'bad' ? '!' : null;

  return (
    <div className={`customer-sprite ${motionClass}${flip ? ' flip' : ''}`}>
      <div className="customer-frame-wrap">
        <div
          className="customer-frame"
          style={{
            width: CHAR_FRAME_W,
            height: CHAR_FRAME_H,
            backgroundImage: `url(${CHAR_SHEET})`,
            backgroundPosition: charSheetPosition(spriteCol, row),
          }}
          role="img"
          aria-label={name}
        />
      </div>
      {showName && <span className="customer-name-tag">{name}</span>}
      {reaction && <span className={`reaction-icon outcome-${outcome}`}>{reaction}</span>}
    </div>
  );
};
