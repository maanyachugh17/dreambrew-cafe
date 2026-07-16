type SpeechBubbleProps = {
  text: string;
  speaker: string;
  tone?: 'mood' | 'reaction';
  label?: string | undefined;
};

export const SpeechBubble = ({
  text,
  speaker,
  tone = 'mood',
  label,
}: SpeechBubbleProps) => (
  <div className={`px-speech ${tone}`} role="status">
    <span className="px-speech-speaker">{speaker}</span>
    <p>{text}</p>
    {label && <span className="px-speech-label">{label}</span>}
    <span className="px-speech-tail" aria-hidden="true" />
  </div>
);
