import {
  type DragEvent as ReactDragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  ImagePlus,
  LockKeyhole,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { getDifficulty, pieceCount } from '@/lib/difficulties';
import {
  CUSTOM_PHOTO_ID,
  getPuzzle,
  puzzleImageUrl,
} from '@/lib/puzzle-catalog';
import {
  createInitialState,
  isComplete,
  movePieceToZone,
  placePiece,
  placedCount,
  tileBackgroundStyle,
  type PieceZone,
  type PuzzlePiece,
  type PuzzleState,
} from '@/lib/puzzle-game';

type PuzzlePlayProps = {
  game: PuzzleState;
  image: string;
  imageAlt: string;
  onChange: (next: PuzzleState) => void;
  onBackToPuzzles: () => void;
  onHome: () => void;
  onAddPhoto: () => void;
};

export function PuzzlePlay({
  game,
  image,
  imageAlt,
  onChange,
  onBackToPuzzles,
  onHome,
  onAddPhoto,
}: PuzzlePlayProps) {
  const difficulty = getDifficulty(game.difficultyId);
  const total = pieceCount(difficulty);
  const cols = game.cols;
  const rows = game.rows;
  const puzzle = getPuzzle(game.puzzleId);
  const title =
    game.puzzleId === CUSTOM_PHOTO_ID
      ? 'Your Photo'
      : (puzzle?.title ?? 'Christmas puzzle');

  const [selectedId, setSelectedId] = useState<PuzzlePiece['id'] | null>(null);
  const [message, setMessage] = useState(
    'Tap a piece, then tap the square where it belongs.',
  );
  const [showCelebration, setShowCelebration] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [mobileTray, setMobileTray] = useState<'bin' | 'saved'>('bin');
  const [trayExpanded, setTrayExpanded] = useState(false);
  const [trayScroll, setTrayScroll] = useState({ start: true, end: true });
  const [canDrag, setCanDrag] = useState(true);
  const dockRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const pointerGesture = useRef<{
    id: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  const selectedPiece =
    game.pieces.find((piece) => piece.id === selectedId) ?? null;
  const homeCount = placedCount(game);
  const binPieces = game.pieces.filter((piece) => piece.zone === 'bin');
  const savedPieces = game.pieces.filter((piece) => piece.zone === 'saved');
  const boardPieces = game.pieces.filter((piece) => piece.zone === 'board');
  const completed = isComplete(game);

  const catalogPuzzle = getPuzzle(game.puzzleId);
  const [imageSize, setImageSize] = useState({
    width: catalogPuzzle?.width ?? 4,
    height: catalogPuzzle?.height ?? 3,
  });

  useEffect(() => {
    let cancelled = false;
    const imageEl = new Image();
    imageEl.src = image;
    void imageEl
      .decode()
      .then(() => {
        if (!cancelled && imageEl.naturalWidth && imageEl.naturalHeight) {
          setImageSize({
            width: imageEl.naturalWidth,
            height: imageEl.naturalHeight,
          });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [image]);

  const boardStyle = useMemo(
    () =>
      ({
        ['--cols' as string]: String(cols),
        ['--rows' as string]: String(rows),
        ['--board-aspect' as string]: `${imageSize.width} / ${imageSize.height}`,
        ['--board-ratio' as string]: String(imageSize.width / imageSize.height),
      }) as const,
    [cols, rows, imageSize.height, imageSize.width],
  );

  useEffect(() => {
    if (completed) {
      setShowCelebration(true);
      setMessage('Every little piece has found its place.');
    }
  }, [completed]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null);
        setShowHint(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse)');
    const update = () => setCanDrag(!media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.body.classList.add('is-playing');
    const media = window.matchMedia('(max-width: 760px)');
    const dock = dockRef.current;
    const applyDockHeight = () => {
      if (!media.matches || !dock) {
        document.documentElement.style.removeProperty('--mobile-dock-height');
        return;
      }
      document.documentElement.style.setProperty(
        '--mobile-dock-height',
        `${Math.ceil(dock.getBoundingClientRect().height)}px`,
      );
    };
    applyDockHeight();
    const observer = dock ? new ResizeObserver(applyDockHeight) : null;
    if (dock && observer) observer.observe(dock);
    media.addEventListener('change', applyDockHeight);
    window.addEventListener('resize', applyDockHeight);
    return () => {
      document.body.classList.remove('is-playing');
      document.documentElement.style.removeProperty('--mobile-dock-height');
      observer?.disconnect();
      media.removeEventListener('change', applyDockHeight);
      window.removeEventListener('resize', applyDockHeight);
    };
  }, []);

  const visibleTrayPieces = mobileTray === 'bin' ? binPieces : savedPieces;
  const trayCanScroll = !(trayScroll.start && trayScroll.end);

  const updateTrayScroll = () => {
    const tray = trayRef.current;
    if (!tray) return;
    if (trayExpanded) {
      setTrayScroll({
        start: tray.scrollTop <= 2,
        end: tray.scrollTop + tray.clientHeight >= tray.scrollHeight - 2,
      });
      return;
    }
    setTrayScroll({
      start: tray.scrollLeft <= 4,
      end: tray.scrollLeft + tray.clientWidth >= tray.scrollWidth - 4,
    });
  };

  useLayoutEffect(() => {
    const tray = trayRef.current;
    if (!tray) return;
    tray.scrollTo({ left: 0, top: 0 });
    updateTrayScroll();
  }, [mobileTray, trayExpanded, visibleTrayPieces.length]);

  useEffect(() => {
    if (selectedId === null) return;
    const tray = trayRef.current;
    const piece = tray?.querySelector<HTMLElement>(
      `[data-testid="piece-${selectedId}"]`,
    );
    piece?.scrollIntoView({
      inline: 'nearest',
      block: 'nearest',
      behavior: 'smooth',
    });
    updateTrayScroll();
  }, [selectedId, trayExpanded, mobileTray]);

  const onPiecePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    pointerGesture.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
  };

  const onPiecePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const gesture = pointerGesture.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    if (
      Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 12
    ) {
      gesture.moved = true;
    }
  };

  const consumePieceTap = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const gesture = pointerGesture.current;
    pointerGesture.current = null;
    if (gesture?.moved) {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }
    return true;
  };

  const choosePiece = (piece: PuzzlePiece) => {
    const nextSelected = selectedId === piece.id ? null : piece.id;
    setSelectedId(nextSelected);
    if (nextSelected !== null) setTrayExpanded(false);
    setMessage(
      selectedId === piece.id
        ? 'Piece put down. Tap another piece when you are ready.'
        : 'Piece picked up. Now tap the square where it belongs.',
    );
  };

  const moveToZone = (pieceId: PuzzlePiece['id'], zone: 'bin' | 'saved') => {
    const piece = game.pieces.find((item) => item.id === pieceId);
    if (!piece) return;
    onChange(movePieceToZone(game, pieceId, zone));
    setSelectedId(null);
    setMessage(
      zone === 'saved'
        ? `Piece ${piece.targetSlot + 1} saved for later.`
        : `Piece ${piece.targetSlot + 1} returned to the bin.`,
    );
  };

  const placeInSlot = (pieceId: number, slot: number) => {
    const piece = game.pieces.find((item) => item.id === pieceId);
    if (!piece) return;
    onChange(placePiece(game, pieceId, slot));
    const correct = piece.targetSlot === slot;
    setSelectedId(null);
    setMessage(
      correct
        ? 'Lovely fit. That piece is home.'
        : 'Piece placed. You can move it any time.',
    );
  };

  const newPuzzle = () => {
    if (
      !window.confirm(
        'Start a fresh puzzle? Your current piece placements will be cleared.',
      )
    ) {
      return;
    }
    onChange(
      createInitialState(game.puzzleId, game.difficultyId, game.cols, game.rows),
    );
    setSelectedId(null);
    setShowCelebration(false);
    setMessage('A fresh puzzle, just for you. Choose a piece to begin.');
  };

  const onDragStart = (event: ReactDragEvent, piece: PuzzlePiece) => {
    event.dataTransfer.setData('text/plain', String(piece.id));
    event.dataTransfer.effectAllowed = 'move';
    setSelectedId(piece.id);
  };

  const dropToZone = (event: ReactDragEvent, zone: 'bin' | 'saved') => {
    event.preventDefault();
    const pieceId = event.dataTransfer.getData('text/plain');
    const piece = game.pieces.find((item) => String(item.id) === pieceId);
    if (piece) moveToZone(piece.id, zone);
  };

  const renderPiece = (piece: PuzzlePiece, zone: PieceZone) => (
    <button
      key={piece.id}
      type="button"
      className={`piece${selectedId === piece.id ? ' is-selected' : ''}`}
      aria-label={`Piece ${piece.targetSlot + 1}, ${zone}${piece.slot !== null ? `, board position ${piece.slot + 1}` : ''}${selectedId === piece.id ? ', selected' : ''}`}
      aria-pressed={selectedId === piece.id}
      data-testid={`piece-${piece.id}`}
      draggable={canDrag}
      onDragStart={(event) => onDragStart(event, piece)}
      onPointerDown={onPiecePointerDown}
      onPointerMove={onPiecePointerMove}
      onPointerCancel={() => {
        pointerGesture.current = null;
      }}
      onClick={(event) => {
        if (!consumePieceTap(event)) return;
        choosePiece(piece);
      }}
      title={`Piece ${piece.targetSlot + 1} — tap to select`}
    >
      <span
        className="tile-image"
        style={tileBackgroundStyle(
          image,
          piece.targetSlot,
          cols,
          rows,
        )}
      />
    </button>
  );

  return (
    <main className="puzzle-app" style={boardStyle}>
      <div className="page-shell">
        <header className="topbar">
          <button
            type="button"
            className="brand brand-button"
            onClick={onHome}
            data-testid="button-home"
          >
            <span className="brand-mark" aria-hidden="true">
              M
            </span>
            <span>Merry Christmas Mom</span>
          </button>
          <div className="local-note">
            <span aria-hidden="true" /> {difficulty.label} · {total} pieces
          </div>
        </header>

        <section className="intro play-intro" aria-labelledby="page-title">
          <div className="eyebrow">A little something made with love</div>
          <h1 id="page-title">{title}</h1>
          <p>Find a cozy spot, and let the picture come together.</p>
        </section>

        <div className="toolbar">
          <div
            className="progress-block"
            aria-label={`${homeCount} of ${total} pieces correctly placed`}
          >
            <div className="progress-copy">
              <strong data-testid="progress-count">
                {homeCount} of {total}
              </strong>{' '}
              pieces home
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Puzzle progress"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={homeCount}
            >
              <div
                className="progress-fill"
                style={{ width: `${(homeCount / total) * 100}%` }}
              />
            </div>
          </div>
          <div className="toolbar-actions">
            <button
              type="button"
              className="button"
              onClick={onBackToPuzzles}
              data-testid="button-back-puzzles"
            >
              <ArrowLeft aria-hidden="true" /> Puzzles
            </button>
            <button
              type="button"
              className="button"
              onClick={() => setShowHint(true)}
              data-testid="button-hint"
            >
              <Eye aria-hidden="true" /> Peek
            </button>
            <button
              type="button"
              className="button"
              onClick={onAddPhoto}
              data-testid="button-add-photo"
            >
              <ImagePlus aria-hidden="true" /> Photo
            </button>
            <button
              type="button"
              className="button"
              onClick={newPuzzle}
              data-testid="button-new-puzzle"
            >
              <RotateCcw aria-hidden="true" /> New
            </button>
          </div>
        </div>

        <div className="game-layout">
          <section className="play-area" aria-labelledby="board-title">
            <div className="board-heading">
              <h2 id="board-title">{title}</h2>
              <span>
                {cols} × {rows} picture puzzle
              </span>
            </div>
            <div
              className="board"
              aria-label={`Puzzle board, ${cols} columns by ${rows} rows`}
              data-testid="puzzle-board"
            >
              {Array.from({ length: total }, (_, slot) => {
                const occupant = boardPieces.find((piece) => piece.slot === slot);
                const isCorrect = occupant?.targetSlot === slot;
                return (
                  <button
                    type="button"
                    key={slot}
                    className={`slot${selectedId !== null ? ' is-target' : ''}${isCorrect ? ' is-correct' : ''}`}
                    aria-label={`Board space ${slot + 1}${occupant ? `, occupied by piece ${occupant.targetSlot + 1}` : ', empty'}${isCorrect ? ', correct' : ''}`}
                    data-testid={`board-slot-${slot}`}
                    draggable={canDrag && Boolean(occupant)}
                    onDragStart={(event) => {
                      if (occupant) onDragStart(event, occupant);
                    }}
                    onClick={() => {
                      if (selectedId !== null) placeInSlot(selectedId, slot);
                      else if (occupant) choosePiece(occupant);
                      else
                        setMessage(
                          'Tap a piece below first, then tap this square.',
                        );
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const pieceId = event.dataTransfer.getData('text/plain');
                      const piece = game.pieces.find(
                        (item) => String(item.id) === pieceId,
                      );
                      if (piece) placeInSlot(piece.id, slot);
                    }}
                  >
                    {occupant ? (
                      <span
                        className="tile-image"
                        style={tileBackgroundStyle(
                          image,
                          occupant.targetSlot,
                          cols,
                          rows,
                        )}
                      />
                    ) : (
                      <span className="slot-number" aria-hidden="true">
                        {slot + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="board-footer">
              <div
                className="status-message"
                role="status"
                aria-live="polite"
                data-testid="game-status"
              >
                {selectedPiece ? (
                  <>
                    <strong>Piece {selectedPiece.targetSlot + 1} selected.</strong>{' '}
                    Tap a board space or choose a tray.
                  </>
                ) : (
                  message
                )}
              </div>
              {selectedPiece && (
                <div
                  className="destination-actions"
                  aria-label="Move selected piece"
                >
                  <button
                    type="button"
                    className="destination-button"
                    onClick={() => moveToZone(selectedPiece.id, 'saved')}
                    data-testid="button-save-selected"
                  >
                    Save for later
                  </button>
                  <button
                    type="button"
                    className="destination-button"
                    onClick={() => moveToZone(selectedPiece.id, 'bin')}
                    data-testid="button-bin-selected"
                  >
                    Back in bin
                  </button>
                </div>
              )}
            </div>
          </section>

          <section
            className="tray-card bin-card"
            aria-labelledby="bin-title"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => dropToZone(event, 'bin')}
          >
            <div className="tray-heading">
              <h2 id="bin-title">The piece bin</h2>
              <span className="count-pill" data-testid="bin-count">
                {binPieces.length}
              </span>
            </div>
            <p className="tray-description">
              Pick up a piece and see where it fits.
            </p>
            <div className="piece-tray" data-testid="piece-bin">
              {binPieces.length ? (
                binPieces.map((piece) => renderPiece(piece, 'bin'))
              ) : (
                <div className="empty-tray">All pieces are out</div>
              )}
            </div>
            {selectedPiece && selectedPiece.zone !== 'bin' && (
              <button
                type="button"
                className="destination-button active"
                onClick={() => moveToZone(selectedPiece.id, 'bin')}
                data-testid="button-return-piece"
              >
                Return selected to bin
              </button>
            )}
          </section>

          <aside
            className="side-stack"
            aria-label="Puzzle pieces and picture reference"
          >
            <section className="preview-card" aria-labelledby="preview-title">
              <div className="preview-top">
                <h2 id="preview-title">The picture</h2>
                <span>Reference</span>
              </div>
              <img
                className="preview-image"
                src={image}
                alt={imageAlt}
                data-testid="puzzle-preview"
              />
              <p className="preview-hint">
                Tap a piece, then tap the board.
              </p>
            </section>

            <section
              className="tray-card saved-card"
              aria-labelledby="saved-title"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => dropToZone(event, 'saved')}
            >
              <div className="tray-heading">
                <h2 id="saved-title">Saved for later</h2>
                <span className="count-pill" data-testid="saved-count">
                  {savedPieces.length}
                </span>
              </div>
              <p className="tray-description">
                Take a little break. Your pieces will be right here.
              </p>
              <div className="piece-tray" data-testid="saved-tray">
                {savedPieces.length ? (
                  savedPieces.map((piece) => renderPiece(piece, 'saved'))
                ) : (
                  <div className="empty-tray">A cozy spot for a pause</div>
                )}
              </div>
              {selectedPiece && selectedPiece.zone !== 'saved' && (
                <button
                  type="button"
                  className="destination-button active"
                  onClick={() => moveToZone(selectedPiece.id, 'saved')}
                  data-testid="button-save-piece"
                >
                  Save selected piece
                </button>
              )}
            </section>

            <div className="privacy-line">
              <LockKeyhole aria-hidden="true" />
              <span>Your photo and puzzle progress stay on this device.</span>
            </div>
          </aside>
        </div>
        <p className="sr-only" data-testid="game-state-summary">
          {homeCount} correctly placed, {savedPieces.length} saved,{' '}
          {binPieces.length} in the bin.
        </p>
      </div>

      <div className="mobile-dock" data-testid="mobile-dock" ref={dockRef}>
        {selectedPiece ? (
          <div className="mobile-selected">
            <span
              className="mobile-selected-piece"
              style={tileBackgroundStyle(image, selectedPiece.targetSlot, cols, rows)}
              aria-hidden="true"
            />
            <div className="mobile-selected-copy">
              <p className="mobile-dock-step" role="status" aria-live="polite">
                Now tap the square where this piece belongs.
              </p>
              <div className="mobile-selected-actions">
                <button
                  type="button"
                  className="destination-button"
                  onClick={() => moveToZone(selectedPiece.id, 'saved')}
                >
                  Save for later
                </button>
                <button
                  type="button"
                  className="destination-button"
                  onClick={() => moveToZone(selectedPiece.id, 'bin')}
                >
                  Put back
                </button>
                <button
                  type="button"
                  className="destination-button"
                  onClick={() => setSelectedId(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="mobile-dock-step" role="status" aria-live="polite">
            Tap a piece, then tap the board.
          </p>
        )}
        <div className="mobile-tray-tabs" role="tablist" aria-label="Piece trays">
          <button
            type="button"
            role="tab"
            aria-selected={mobileTray === 'bin'}
            className={`mobile-tray-tab${mobileTray === 'bin' ? ' is-active' : ''}`}
            onClick={() => {
              setMobileTray('bin');
              setTrayExpanded(false);
            }}
          >
            Pieces ({binPieces.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTray === 'saved'}
            className={`mobile-tray-tab${mobileTray === 'saved' ? ' is-active' : ''}`}
            onClick={() => {
              setMobileTray('saved');
              setTrayExpanded(false);
            }}
          >
            Saved ({savedPieces.length})
          </button>
        </div>
        <div
          className={`mobile-tray-shell${trayExpanded ? ' is-expanded' : ''}${trayScroll.start ? '' : ' can-scroll-start'}${trayScroll.end ? '' : ' can-scroll-end'}`}
        >
          <div className="mobile-tray-toolbar">
            <p className="mobile-tray-hint">
              {visibleTrayPieces.length === 0
                ? mobileTray === 'bin'
                  ? 'The board has every piece'
                  : 'Saved pieces will wait here'
                : trayExpanded
                  ? 'Scroll to see every piece, then tap one'
                  : trayCanScroll
                    ? 'Swipe sideways to see more'
                    : 'Tap a piece to pick it up'}
            </p>
            {trayExpanded || trayCanScroll ? (
              <button
                type="button"
                className="mobile-browse-toggle"
                onClick={() => setTrayExpanded((current) => !current)}
                aria-pressed={trayExpanded}
                data-testid="button-browse-pieces"
              >
                {trayExpanded ? (
                  <>
                    <Minimize2 aria-hidden="true" /> Show board
                  </>
                ) : (
                  <>
                    <Maximize2 aria-hidden="true" /> Browse all
                  </>
                )}
              </button>
            ) : null}
          </div>
          <div
            className={`mobile-piece-tray${trayExpanded ? ' is-expanded' : ''}`}
            data-testid="mobile-piece-tray"
            ref={trayRef}
            onScroll={updateTrayScroll}
          >
            {visibleTrayPieces.length ? (
              visibleTrayPieces.map((piece) => renderPiece(piece, mobileTray))
            ) : (
              <div className="empty-tray">
                {mobileTray === 'bin' ? 'All pieces are on the board' : 'No saved pieces yet'}
              </div>
            )}
          </div>
        </div>
      </div>

      {showHint && (
        <div
          className="hint-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Puzzle picture hint"
          data-testid="hint-dialog"
        >
          <button
            type="button"
            className="picker-backdrop"
            aria-label="Close hint"
            onClick={() => setShowHint(false)}
          />
          <div className="hint-card">
            <img src={image} alt={imageAlt} />
            <button
              type="button"
              className="button button-primary"
              onClick={() => setShowHint(false)}
            >
              Back to the puzzle
            </button>
          </div>
        </div>
      )}

      {showCelebration && completed && (
        <div
          className="celebration"
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebration-title"
          data-testid="celebration-dialog"
        >
          <div className="celebration-card">
            <div className="celebration-mark">
              <Check aria-hidden="true" />
            </div>
            <div className="eyebrow">A perfect little picture</div>
            <h2 id="celebration-title">You did it, Mom!</h2>
            <p>
              Every piece is home. May your Christmas be filled with twinkling
              lights, warm cocoa, and the people you love.
            </p>
            <div className="celebration-actions">
              <button
                type="button"
                className="button button-primary"
                onClick={() => setShowCelebration(false)}
                data-testid="button-close-celebration"
              >
                <X aria-hidden="true" /> Take it all in
              </button>
              <button
                type="button"
                className="button"
                onClick={onBackToPuzzles}
                data-testid="button-celebration-puzzles"
              >
                Choose another puzzle
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function resolvePuzzleImage(
  puzzleId: string,
  customPhoto: string | null,
): { src: string; alt: string } {
  if (puzzleId === CUSTOM_PHOTO_ID && customPhoto) {
    return {
      src: customPhoto,
      alt: 'Your family photo, used as the puzzle picture',
    };
  }
  const puzzle = getPuzzle(puzzleId) ?? getPuzzle('village-scene');
  return {
    src: puzzleImageUrl(puzzle?.image ?? 'puzzles/village-scene.svg'),
    alt: puzzle?.alt ?? 'Christmas puzzle picture',
  };
}
