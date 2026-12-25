import { SnowFall } from '@/components/snow-fall';
import {
  DIFFICULTIES,
  pieceCount,
  type DifficultyId,
} from '@/lib/difficulties';

type LandingScreenProps = {
  onSelectDifficulty: (id: DifficultyId) => void;
  onContinue?: () => void;
  continueLabel?: string;
};

export function LandingScreen({
  onSelectDifficulty,
  onContinue,
  continueLabel,
}: LandingScreenProps) {
  return (
    <main className="landing-screen">
      <SnowFall />
      <div className="landing-glow" aria-hidden="true" />
      <div className="landing-hills" aria-hidden="true" />
      <div className="landing-trees" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>

      <div className="landing-shell">
        <p className="landing-kicker">A Christmas gift, just for you</p>
        <h1>Merry Christmas Mom</h1>
        <p className="landing-lead">
          Tap a difficulty, pick a picture, then tap pieces into place.
        </p>

        {onContinue && continueLabel ? (
          <button
            type="button"
            className="landing-continue"
            onClick={onContinue}
            data-testid="button-continue-puzzle"
          >
            Continue {continueLabel}
          </button>
        ) : null}

        <section className="difficulty-panel" aria-labelledby="difficulty-title">
          <h2 id="difficulty-title">Pick your puzzle difficulty</h2>
          <div className="difficulty-grid">
            {DIFFICULTIES.map((difficulty) => (
              <button
                key={difficulty.id}
                type="button"
                className={`difficulty-card${difficulty.id === 'ms-claus' ? ' is-special' : ''}`}
                onClick={() => onSelectDifficulty(difficulty.id)}
                data-testid={`difficulty-${difficulty.id}`}
              >
                <span className="difficulty-label">{difficulty.label}</span>
                <span className="difficulty-pieces">
                  {pieceCount(difficulty)} pieces
                </span>
                <span className="difficulty-blurb">{difficulty.blurb}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
