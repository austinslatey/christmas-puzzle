import { type DragEvent as ReactDragEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Check, ImagePlus, LockKeyhole, RotateCcw, X } from 'lucide-react';
import {
  createInitialState,
  loadSavedState,
  movePieceToZone,
  placePiece,
  saveState,
  compressPhotoFile,
  TOTAL_PIECES,
  type PieceZone,
  type PuzzlePiece,
  type PuzzleState,
} from '@/lib/puzzle-game';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

function Home() {
  const [game, setGame] = useState<PuzzleState>(() => loadSavedState());
  const [selectedId, setSelectedId] = useState<PuzzlePiece['id'] | null>(null);
  const [message, setMessage] = useState('Choose a piece, then tap a spot on the board.');
  const [showCelebration, setShowCelebration] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const starterImage = `${import.meta.env.BASE_URL}village-scene.svg`;
  const image = game.imageData || starterImage;
  const selectedPiece = game.pieces.find((piece) => piece.id === selectedId) ?? null;
  const placedCount = game.pieces.filter((piece) => piece.zone === 'board' && piece.slot === piece.targetSlot).length;
  const binPieces = game.pieces.filter((piece) => piece.zone === 'bin');
  const savedPieces = game.pieces.filter((piece) => piece.zone === 'saved');
  const boardPieces = game.pieces.filter((piece) => piece.zone === 'board');
  const completed = placedCount === TOTAL_PIECES;

  useEffect(() => {
    try {
      saveState(game);
    } catch {
      setMessage('This browser could not save your puzzle on this device. Try freeing some browser storage.');
    }
  }, [game]);
  useEffect(() => {
    if (completed) {
      setShowCelebration(true);
      setMessage('Every little piece has found its place.');
    }
  }, [completed]);

  const updateGame = (next: PuzzleState) => {
    setGame(next);
  };
  const choosePiece = (piece: PuzzlePiece) => {
    setSelectedId((current) => current === piece.id ? null : piece.id);
    setMessage(selectedId === piece.id ? 'Piece selection cleared.' : `Piece ${piece.targetSlot + 1} selected. Choose where it belongs.`);
  };
  const moveToZone = (pieceId: PuzzlePiece['id'], zone: 'bin' | 'saved') => {
    const piece = game.pieces.find((item) => item.id === pieceId);
    if (!piece) return;
    updateGame(movePieceToZone(game, pieceId, zone));
    setSelectedId(null);
    setMessage(zone === 'saved' ? `Piece ${piece.targetSlot + 1} saved for later.` : `Piece ${piece.targetSlot + 1} returned to the bin.`);
  };
  const placeInSlot = (pieceId: number, slot: number) => {
    const piece = game.pieces.find((item) => item.id === pieceId);
    if (!piece) return;
    const next = placePiece(game, pieceId, slot);
    updateGame(next);
    const correct = piece.targetSlot === slot;
    setSelectedId(null);
    setMessage(correct ? 'Lovely fit. That piece is home.' : 'Piece placed. You can move it any time.');
  };
  const handlePhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMessage('Please choose an image file.');
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    try {
      const imageData = await compressPhotoFile(file);
      updateGame({ ...game, imageData });
      setMessage('Your family photo is ready for the puzzle.');
    } catch {
      setMessage('That photo could not be loaded. Try another image.');
    }
    if (fileInput.current) fileInput.current.value = '';
  };
  const newPuzzle = () => {
    if (!window.confirm('Start a fresh puzzle? Your current piece placements will be cleared.')) return;
    const fresh = createInitialState();
    updateGame({ ...fresh, imageData: game.imageData });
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
      draggable
      onDragStart={(event) => onDragStart(event, piece)}
      onClick={() => choosePiece(piece)}
      title={`Piece ${piece.targetSlot + 1} — tap to select`}
    >
      <span className="tile-image" style={{ backgroundImage: `url("${image}")`, backgroundPosition: `${(piece.targetSlot % 4) * 100 / 3}% ${Math.floor(piece.targetSlot / 4) * 100 / 2}%` }} />
    </button>
  );

  return (
    <main className="puzzle-app">
      <div className="page-shell">
        <header className="topbar">
          <div className="brand"><span className="brand-mark" aria-hidden="true">M</span><span>A Christmas surprise</span></div>
          <div className="local-note"><span aria-hidden="true" /> Just for you, Melissa</div>
        </header>
        <section className="intro" aria-labelledby="page-title">
          <div className="eyebrow">A little something made with love</div>
          <h1 id="page-title">Merry Christmas, Melissa</h1>
          <p>Your village is waiting. Find a cozy spot, and let the picture come together.</p>
        </section>

        <div className="toolbar">
          <div className="progress-block" aria-label={`${placedCount} of ${TOTAL_PIECES} pieces correctly placed`}>
            <div className="progress-copy"><strong data-testid="progress-count">{placedCount} of {TOTAL_PIECES}</strong> pieces home</div>
            <div className="progress-track" role="progressbar" aria-label="Puzzle progress" aria-valuemin={0} aria-valuemax={TOTAL_PIECES} aria-valuenow={placedCount}>
              <div className="progress-fill" style={{ width: `${placedCount / TOTAL_PIECES * 100}%` }} />
            </div>
          </div>
          <div className="toolbar-actions">
            <button type="button" className="button" onClick={() => fileInput.current?.click()} data-testid="button-add-photo">
              <ImagePlus aria-hidden="true" /> Add a photo
            </button>
            <button type="button" className="button" onClick={newPuzzle} data-testid="button-new-puzzle">
              <RotateCcw aria-hidden="true" /> New puzzle
            </button>
          </div>
        </div>

        <div className="game-layout">
          <section className="play-area" aria-labelledby="board-title">
            <div className="board-heading">
              <h2 id="board-title">The village scene</h2>
              <span>12-piece picture puzzle</span>
            </div>
            <div className="board" aria-label="Puzzle board, four columns by three rows" data-testid="puzzle-board">
              {Array.from({ length: TOTAL_PIECES }, (_, slot) => {
                const occupant = boardPieces.find((piece) => piece.slot === slot);
                const isCorrect = occupant?.targetSlot === slot;
                return (
                  <button
                    type="button"
                    key={slot}
                   className={`slot${selectedId !== null ? ' is-selected' : ''}${isCorrect ? ' is-correct' : ''}`}
                    aria-label={`Board space ${slot + 1}${occupant ? `, occupied by piece ${occupant.targetSlot + 1}` : ', empty'}${isCorrect ? ', correct' : ''}`}
                    data-testid={`board-slot-${slot}`}
                    draggable={Boolean(occupant)}
                    onDragStart={(event) => {
                      if (occupant) onDragStart(event, occupant);
                    }}
                    onClick={() => {
                       if (selectedId !== null) placeInSlot(selectedId, slot);
                      else if (occupant) choosePiece(occupant);
                      else setMessage('Choose a piece from the bin or saved tray first.');
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const pieceId = event.dataTransfer.getData('text/plain');
                      const piece = game.pieces.find((item) => String(item.id) === pieceId);
                      if (piece) placeInSlot(piece.id, slot);
                    }}
                  >
                    {occupant
                      ? <span className="tile-image" style={{ backgroundImage: `url("${image}")`, backgroundPosition: `${(occupant.targetSlot % 4) * 100 / 3}% ${Math.floor(occupant.targetSlot / 4) * 100 / 2}%` }} />
                      : <span className="slot-number" aria-hidden="true">{slot + 1}</span>}
                  </button>
                );
              })}
            </div>
            <div className="board-footer">
              <div className="status-message" role="status" aria-live="polite" data-testid="game-status">
                {selectedPiece ? <><strong>Piece {selectedPiece.targetSlot + 1} selected.</strong> Tap a board space or choose a tray.</> : message}
              </div>
              {selectedPiece && (
                <div className="destination-actions" aria-label="Move selected piece">
                  <button type="button" className="destination-button" onClick={() => moveToZone(selectedPiece.id, 'saved')} data-testid="button-save-selected">Save for later</button>
                  <button type="button" className="destination-button" onClick={() => moveToZone(selectedPiece.id, 'bin')} data-testid="button-bin-selected">Back in bin</button>
                </div>
              )}
            </div>
          </section>

          <aside className="side-stack" aria-label="Puzzle pieces and picture reference">
            <section className="preview-card" aria-labelledby="preview-title">
              <div className="preview-top"><h2 id="preview-title">The picture</h2><span>Reference</span></div>
              <img className="preview-image" src={image} alt={game.imageData ? 'Your family photo, used as the puzzle picture' : 'Christmas village beneath softly falling snow, with cinnamon rolls on a plate'} data-testid="puzzle-preview" />
              <p className="preview-hint">{game.imageData ? 'A lovely family memory, ready to piece together.' : 'A snowy village and a cinnamon-roll treat to get you started.'}</p>
              <label className="photo-control" htmlFor="family-photo">
                <ImagePlus aria-hidden="true" /> {game.imageData ? 'Change photo' : 'Add your family photo'}
              </label>
              <input ref={fileInput} id="family-photo" className="photo-input" type="file" accept="image/*" aria-label="Choose a family photo for the puzzle" data-testid="input-family-photo" onChange={(event) => void handlePhoto(event.currentTarget.files?.[0])} />
            </section>

            <section className="tray-card" aria-labelledby="saved-title" onDragOver={(event) => event.preventDefault()} onDrop={(event) => dropToZone(event, 'saved')}>
              <div className="tray-heading"><h2 id="saved-title">Saved for later</h2><span className="count-pill" data-testid="saved-count">{savedPieces.length}</span></div>
              <p className="tray-description">Take a little break. Your pieces will be right here.</p>
              <div className="piece-tray" data-testid="saved-tray">
                {savedPieces.length ? savedPieces.map((piece) => renderPiece(piece, 'saved')) : <div className="empty-tray">A cozy spot for a pause</div>}
              </div>
              {selectedPiece && selectedPiece.zone !== 'saved' && <button type="button" className="destination-button active" onClick={() => moveToZone(selectedPiece.id, 'saved')} data-testid="button-save-piece">Save selected piece</button>}
            </section>

            <section className="tray-card bin-card" aria-labelledby="bin-title" onDragOver={(event) => event.preventDefault()} onDrop={(event) => dropToZone(event, 'bin')}>
              <div className="tray-heading"><h2 id="bin-title">The piece bin</h2><span className="count-pill" data-testid="bin-count">{binPieces.length}</span></div>
              <p className="tray-description">Pick up a piece and see where it fits.</p>
              <div className="piece-tray" data-testid="piece-bin">
                {binPieces.length ? binPieces.map((piece) => renderPiece(piece, 'bin')) : <div className="empty-tray">All pieces are out</div>}
              </div>
              {selectedPiece && selectedPiece.zone !== 'bin' && <button type="button" className="destination-button active" onClick={() => moveToZone(selectedPiece.id, 'bin')} data-testid="button-return-piece">Return selected to bin</button>}
            </section>

            <div className="privacy-line"><LockKeyhole aria-hidden="true" /><span>Your photo and puzzle progress stay on this device.</span></div>
          </aside>
        </div>
        <p className="sr-only" data-testid="game-state-summary">{placedCount} correctly placed, {savedPieces.length} saved, {binPieces.length} in the bin.</p>
      </div>

      {showCelebration && completed && (
        <div className="celebration" role="dialog" aria-modal="true" aria-labelledby="celebration-title" data-testid="celebration-dialog">
          <div className="celebration-card">
            <div className="celebration-mark"><Check aria-hidden="true" /></div>
            <div className="eyebrow">A perfect little picture</div>
            <h2 id="celebration-title">You did it, Melissa!</h2>
            <p>Every piece is home. May your Christmas be filled with twinkling village lights, cinnamon rolls, and the people you love.</p>
            <button type="button" className="button button-primary" onClick={() => setShowCelebration(false)} data-testid="button-close-celebration">
              <X aria-hidden="true" /> Take it all in
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
