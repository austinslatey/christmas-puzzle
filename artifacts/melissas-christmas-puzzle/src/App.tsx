import { type ReactNode, useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { LandingScreen } from '@/components/landing-screen';
import { PuzzlePicker } from '@/components/puzzle-picker';
import { PuzzlePlay, resolvePuzzleImage } from '@/components/puzzle-play';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { getDifficulty, gridForImage, type DifficultyId } from '@/lib/difficulties';
import { CUSTOM_PHOTO_ID, getPuzzle, puzzleImageUrl } from '@/lib/puzzle-catalog';
import {
  compressPhotoFile,
  createInitialState,
  getSession,
  loadLibrary,
  measureImage,
  saveLibrary,
  upsertSession,
  type PuzzleState,
  type SavedLibrary,
} from '@/lib/puzzle-game';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Home() {
  const [library, setLibrary] = useState<SavedLibrary>(() => loadLibrary());
  const [screen, setScreen] = useState<'landing' | 'playing'>('landing');
  const [difficultyId, setDifficultyId] = useState<DifficultyId | null>(
    library.lastDifficultyId,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [game, setGame] = useState<PuzzleState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      saveLibrary(library);
    } catch {
      setNotice(
        'This browser could not save your puzzle on this device. Try freeing some browser storage.',
      );
    }
  }, [library]);

  const persistGame = (next: PuzzleState) => {
    setGame(next);
    setLibrary((current) => upsertSession(current, next));
  };

  const startPuzzle = async (
    puzzleId: string,
    nextDifficulty: DifficultyId,
    reuseProgress = true,
    customSrc?: string | null,
  ) => {
    const difficulty = getDifficulty(nextDifficulty);
    const catalogPuzzle = getPuzzle(puzzleId);
    let width = catalogPuzzle?.width ?? 4;
    let height = catalogPuzzle?.height ?? 3;

    try {
      if (catalogPuzzle) {
        const measured = await measureImage(puzzleImageUrl(catalogPuzzle.image));
        width = measured.width;
        height = measured.height;
      } else {
        const src = customSrc ?? library.customPhoto;
        if (src) {
          const measured = await measureImage(src);
          width = measured.width;
          height = measured.height;
        }
      }
    } catch {
      // Fall back to catalog dimensions or a 4:3 board.
    }

    const grid = gridForImage(difficulty, width, height);
    const saved = reuseProgress
      ? getSession(library, puzzleId, nextDifficulty)
      : null;
    const next =
      saved && saved.cols === grid.cols && saved.rows === grid.rows
        ? saved
        : createInitialState(puzzleId, nextDifficulty, grid.cols, grid.rows);
    setDifficultyId(nextDifficulty);
    persistGame(next);
    setPickerOpen(false);
    setScreen('playing');
    setNotice(null);
  };

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice('Please choose an image file.');
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    try {
      const imageData = await compressPhotoFile(file);
      setLibrary((current) => ({ ...current, customPhoto: imageData }));
      if (difficultyId) {
        void startPuzzle(CUSTOM_PHOTO_ID, difficultyId, false, imageData);
      } else {
        setNotice('Your photo is ready. Pick a difficulty to begin.');
      }
    } catch {
      setNotice('That photo could not be loaded. Try another image.');
    }
    if (fileInput.current) fileInput.current.value = '';
  };

  const continueLabel = (() => {
    if (!library.lastPuzzleId || !library.lastDifficultyId) return undefined;
    const saved = getSession(
      library,
      library.lastPuzzleId,
      library.lastDifficultyId,
    );
    if (!saved) return undefined;
    const puzzleName =
      library.lastPuzzleId === CUSTOM_PHOTO_ID
        ? 'your photo'
        : (getPuzzle(library.lastPuzzleId)?.title ?? 'your puzzle');
    return `${puzzleName} · ${getDifficulty(library.lastDifficultyId).label}`;
  })();

  const image = game
    ? resolvePuzzleImage(game.puzzleId, library.customPhoto)
    : null;

  return (
    <>
      <input
        ref={fileInput}
        className="photo-input"
        type="file"
        accept="image/*"
        aria-label="Choose a family photo for the puzzle"
        data-testid="input-family-photo"
        onChange={(event) => void handlePhoto(event.currentTarget.files?.[0])}
      />

      {screen === 'landing' || !game || !image ? (
        <LandingScreen
          onSelectDifficulty={(id) => {
            setDifficultyId(id);
            setPickerOpen(true);
          }}
          onContinue={
            continueLabel && library.lastPuzzleId && library.lastDifficultyId
              ? () =>
                  void startPuzzle(
                    library.lastPuzzleId!,
                    library.lastDifficultyId!,
                    true,
                  )
              : undefined
          }
          continueLabel={continueLabel}
        />
      ) : (
        <PuzzlePlay
          game={game}
          image={image.src}
          imageAlt={image.alt}
          onChange={persistGame}
          onBackToPuzzles={() => {
            setDifficultyId(game.difficultyId);
            setPickerOpen(true);
          }}
          onHome={() => {
            setScreen('landing');
            setPickerOpen(false);
          }}
          onAddPhoto={() => fileInput.current?.click()}
        />
      )}

      {pickerOpen && difficultyId ? (
        <PuzzlePicker
          difficultyId={difficultyId}
          library={library}
          onClose={() => setPickerOpen(false)}
          onBackToGreeting={() => {
            setPickerOpen(false);
            setScreen('landing');
          }}
          onChangeDifficulty={setDifficultyId}
          onSelectPuzzle={(puzzleId) => void startPuzzle(puzzleId, difficultyId)}
          onAddPhoto={() => fileInput.current?.click()}
        />
      ) : null}

      {notice ? (
        <div className="app-notice" role="status">
          {notice}
        </div>
      ) : null}
    </>
  );
}

function Router() {
  return (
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
