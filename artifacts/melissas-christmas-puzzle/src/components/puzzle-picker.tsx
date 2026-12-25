import { useEffect, useId, useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import {
  DIFFICULTIES,
  getDifficulty,
  pieceCount,
  type DifficultyId,
} from '@/lib/difficulties';
import {
  CUSTOM_PHOTO_ID,
  customPhotoPuzzle,
  puzzleImageUrl,
  puzzlesByGroup,
  type PuzzleDefinition,
} from '@/lib/puzzle-catalog';
import {
  getSession,
  isComplete,
  placedCount,
  type SavedLibrary,
} from '@/lib/puzzle-game';

type PuzzlePickerProps = {
  difficultyId: DifficultyId;
  library: SavedLibrary;
  onClose: () => void;
  onBackToGreeting: () => void;
  onChangeDifficulty: (id: DifficultyId) => void;
  onSelectPuzzle: (puzzleId: string) => void;
  onAddPhoto: () => void;
};

export function PuzzlePicker({
  difficultyId,
  library,
  onClose,
  onBackToGreeting,
  onChangeDifficulty,
  onSelectPuzzle,
  onAddPhoto,
}: PuzzlePickerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const difficulty = getDifficulty(difficultyId);
  const customPuzzle = customPhotoPuzzle(Boolean(library.customPhoto));
  const familyPuzzles: PuzzleDefinition[] = [
    ...puzzlesByGroup('family'),
    customPuzzle,
  ];
  const holidayPuzzles = puzzlesByGroup('holiday');

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const focusable = dialog?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const items = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((item) => !item.hasAttribute('disabled'));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <div className="picker-overlay" data-testid="puzzle-picker">
      <button
        type="button"
        className="picker-backdrop"
        aria-label="Close puzzle picker"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        className="picker-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="picker-header">
          <div>
            <p className="eyebrow">Choose a picture</p>
            <h2 id={titleId}>Pick a puzzle</h2>
            <p className="picker-difficulty">
              Playing <strong>{difficulty.label}</strong> · {pieceCount(difficulty)} pieces
            </p>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close puzzle picker"
            data-testid="button-close-picker"
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="picker-switch" role="group" aria-label="Switch difficulty">
          {DIFFICULTIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`picker-chip${item.id === difficultyId ? ' is-active' : ''}`}
              onClick={() => onChangeDifficulty(item.id)}
              aria-pressed={item.id === difficultyId}
              data-testid={`picker-difficulty-${item.id}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <PickerSection
          title="Family photos"
          puzzles={familyPuzzles}
          difficultyId={difficultyId}
          library={library}
          onSelectPuzzle={onSelectPuzzle}
          onAddPhoto={onAddPhoto}
        />
        <PickerSection
          title="Holiday pictures"
          puzzles={holidayPuzzles}
          difficultyId={difficultyId}
          library={library}
          onSelectPuzzle={onSelectPuzzle}
          onAddPhoto={onAddPhoto}
        />

        <footer className="picker-footer">
          <button
            type="button"
            className="button"
            onClick={onBackToGreeting}
            data-testid="button-back-to-greeting"
          >
            Back to greeting
          </button>
          {library.customPhoto ? (
            <button
              type="button"
              className="button"
              onClick={onAddPhoto}
              data-testid="button-change-photo"
            >
              <ImagePlus aria-hidden="true" /> Change photo
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  );
}

function PickerSection({
  title,
  puzzles,
  difficultyId,
  library,
  onSelectPuzzle,
  onAddPhoto,
}: {
  title: string;
  puzzles: PuzzleDefinition[];
  difficultyId: DifficultyId;
  library: SavedLibrary;
  onSelectPuzzle: (puzzleId: string) => void;
  onAddPhoto: () => void;
}) {
  const difficulty = getDifficulty(difficultyId);
  const total = pieceCount(difficulty);

  return (
    <section className="picker-section">
      <h3>{title}</h3>
      <div className="picker-grid">
        {puzzles.map((puzzle) => {
          const isCustom = puzzle.id === CUSTOM_PHOTO_ID;
          const imageSrc = isCustom
            ? library.customPhoto
            : puzzleImageUrl(puzzle.image);
          const saved = getSession(library, puzzle.id, difficultyId);
          const progress = saved ? placedCount(saved) : 0;
          const complete = saved ? isComplete(saved) : false;

          return (
            <button
              key={puzzle.id}
              type="button"
              className={`picker-card${isCustom ? ' is-custom' : ''}`}
              onClick={() => {
                if (isCustom && !library.customPhoto) {
                  onAddPhoto();
                  return;
                }
                onSelectPuzzle(puzzle.id);
              }}
              data-testid={`puzzle-card-${puzzle.id}`}
            >
              <span className="picker-thumb">
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt=""
                    style={{ objectPosition: puzzle.thumbPosition ?? 'center top' }}
                  />
                ) : (
                  <span className="picker-thumb-empty">
                    <ImagePlus aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className="picker-card-copy">
                <strong>{puzzle.title}</strong>
                <span>{puzzle.subtitle}</span>
                {saved ? (
                  <em>
                    {complete
                      ? 'Completed — play again anytime'
                      : `${progress} of ${total} pieces home`}
                  </em>
                ) : (
                  <em>
                    {isCustom && !library.customPhoto
                      ? 'Tap to add a photo'
                      : 'Start this puzzle'}
                  </em>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
