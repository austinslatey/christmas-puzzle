import {
  getDifficulty,
  isDifficultyId,
  pieceCount,
  type DifficultyId,
} from '@/lib/difficulties';
import { CUSTOM_PHOTO_ID } from '@/lib/puzzle-catalog';

export type PieceZone = 'bin' | 'board' | 'saved';

export type PuzzlePiece = {
  id: number;
  targetSlot: number;
  zone: PieceZone;
  slot: number | null;
};

export type PuzzleState = {
  puzzleId: string;
  difficultyId: DifficultyId;
  cols: number;
  rows: number;
  pieces: PuzzlePiece[];
};

export type SavedLibrary = {
  customPhoto: string | null;
  lastPuzzleId: string | null;
  lastDifficultyId: DifficultyId | null;
  sessions: Record<string, PuzzleState>;
};

const STORAGE_KEY = 'melissa-christmas-puzzle-v2';
const LEGACY_STORAGE_KEY = 'melissa-christmas-puzzle-v1';

export function sessionKey(puzzleId: string, difficultyId: DifficultyId): string {
  return `${puzzleId}::${difficultyId}`;
}

export function createInitialState(
  puzzleId: string,
  difficultyId: DifficultyId,
  cols = getDifficulty(difficultyId).cols,
  rows = getDifficulty(difficultyId).rows,
): PuzzleState {
  const total = cols * rows;
  const pieces: PuzzlePiece[] = Array.from({ length: total }, (_, id) => ({
    id,
    targetSlot: id,
    zone: 'bin',
    slot: null,
  }));

  for (let index = pieces.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pieces[index], pieces[swapIndex]] = [pieces[swapIndex], pieces[index]];
  }

  return { puzzleId, difficultyId, cols, rows, pieces };
}

export async function measureImage(
  src: string,
): Promise<{ width: number; height: number }> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return {
    width: image.naturalWidth || 4,
    height: image.naturalHeight || 3,
  };
}

export function emptyLibrary(): SavedLibrary {
  return {
    customPhoto: null,
    lastPuzzleId: null,
    lastDifficultyId: null,
    sessions: {},
  };
}

export function loadLibrary(): SavedLibrary {
  if (typeof window === 'undefined') return emptyLibrary();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isSavedLibrary(parsed)) return restoreLibrary(parsed);
    }

    const migrated = migrateLegacyState();
    if (migrated) {
      saveLibrary(migrated);
      return migrated;
    }
  } catch {
    return emptyLibrary();
  }

  return emptyLibrary();
}

export function saveLibrary(library: SavedLibrary): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
}

export function getSession(
  library: SavedLibrary,
  puzzleId: string,
  difficultyId: DifficultyId,
): PuzzleState | null {
  const saved = library.sessions[sessionKey(puzzleId, difficultyId)];
  if (!saved) return null;
  if (!isPuzzleState(saved) || saved.puzzleId !== puzzleId) {
    return null;
  }
  if (saved.difficultyId !== difficultyId) return null;
  return restoreLoosePieces(saved);
}

function restoreLoosePieces(state: PuzzleState): PuzzleState {
  if (!state.pieces.some((piece) => piece.zone === 'saved')) return state;
  return {
    ...state,
    pieces: state.pieces.map((piece) =>
      piece.zone === 'saved' ? { ...piece, zone: 'bin', slot: null } : piece,
    ),
  };
}

function restoreLibrary(library: SavedLibrary): SavedLibrary {
  return {
    ...library,
    sessions: Object.fromEntries(
      Object.entries(library.sessions).map(([key, state]) => [
        key,
        restoreLoosePieces(state),
      ]),
    ),
  };
}

export function upsertSession(
  library: SavedLibrary,
  state: PuzzleState,
): SavedLibrary {
  return {
    ...library,
    lastPuzzleId: state.puzzleId,
    lastDifficultyId: state.difficultyId,
    sessions: {
      ...library.sessions,
      [sessionKey(state.puzzleId, state.difficultyId)]: state,
    },
  };
}

export function placedCount(state: PuzzleState): number {
  return state.pieces.filter(
    (piece) => piece.zone === 'board' && piece.slot === piece.targetSlot,
  ).length;
}

export function isComplete(state: PuzzleState): boolean {
  return placedCount(state) === state.pieces.length;
}

export function placePiece(
  state: PuzzleState,
  pieceId: number,
  slot: number,
): PuzzleState {
  const total = state.pieces.length;
  if (slot < 0 || slot >= total) return state;

  const movingPiece = state.pieces.find((piece) => piece.id === pieceId);
  if (!movingPiece) return state;

  const occupyingPiece = state.pieces.find(
    (piece) => piece.zone === 'board' && piece.slot === slot,
  );
  if (occupyingPiece?.id === pieceId) return state;

  const nextPieces = state.pieces.map((piece) => {
    if (piece.id === pieceId) {
      return { ...piece, zone: 'board' as const, slot };
    }

    if (occupyingPiece?.id === piece.id) {
      if (movingPiece.zone === 'board' && movingPiece.slot !== null) {
        return { ...piece, zone: 'board' as const, slot: movingPiece.slot };
      }
      return { ...piece, zone: 'bin' as const, slot: null };
    }

    return piece;
  });

  return { ...state, pieces: nextPieces };
}

export function movePieceToZone(
  state: PuzzleState,
  pieceId: number,
  zone: 'bin' | 'saved',
): PuzzleState {
  return {
    ...state,
    pieces: state.pieces.map((piece) =>
      piece.id === pieceId ? { ...piece, zone, slot: null } : piece,
    ),
  };
}

export function tileBackgroundStyle(
  image: string,
  targetSlot: number,
  cols: number,
  rows: number,
): {
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition: string;
} {
  const col = targetSlot % cols;
  const row = Math.floor(targetSlot / cols);
  const x = cols <= 1 ? 0 : (col * 100) / (cols - 1);
  const y = rows <= 1 ? 0 : (row * 100) / (rows - 1);

  return {
    backgroundImage: `url(${JSON.stringify(image)})`,
    backgroundSize: `${cols * 100}% ${rows * 100}%`,
    backgroundPosition: `${x}% ${y}%`,
  };
}

export async function compressPhotoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file to use for the puzzle.');
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('That photo is very large. Please choose one under 25 MB.');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const maxSide = 1400;
    const scale = Math.min(
      1,
      maxSide / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not prepare that photo.');

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.84);
  } catch (error) {
    if (error instanceof Error && error.message) throw error;
    throw new Error('That photo could not be opened. Try a different image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function migrateLegacyState(): SavedLibrary | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const candidate = parsed as {
      pieces?: unknown;
      imageData?: unknown;
    };
    if (!Array.isArray(candidate.pieces) || candidate.pieces.length !== 12) {
      return null;
    }

    const pieces = candidate.pieces as PuzzlePiece[];
    const puzzleId =
      typeof candidate.imageData === 'string' && candidate.imageData
        ? CUSTOM_PHOTO_ID
        : 'village-scene';
    const state: PuzzleState = {
      puzzleId,
      difficultyId: 'average',
      cols: 4,
      rows: 3,
      pieces,
    };
    if (!isPuzzleState(state)) return null;

    return {
      customPhoto:
        typeof candidate.imageData === 'string' ? candidate.imageData : null,
      lastPuzzleId: puzzleId,
      lastDifficultyId: 'average',
      sessions: { [sessionKey(puzzleId, 'average')]: state },
    };
  } catch {
    return null;
  }
}

function isSavedLibrary(value: unknown): value is SavedLibrary {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SavedLibrary>;
  if (
    candidate.customPhoto !== null &&
    typeof candidate.customPhoto !== 'string'
  ) {
    return false;
  }
  if (
    candidate.lastPuzzleId !== null &&
    typeof candidate.lastPuzzleId !== 'string'
  ) {
    return false;
  }
  if (
    candidate.lastDifficultyId !== null &&
    !isDifficultyId(candidate.lastDifficultyId)
  ) {
    return false;
  }
  if (!candidate.sessions || typeof candidate.sessions !== 'object') {
    return false;
  }

  return Object.entries(candidate.sessions).every(([key, session]) => {
    if (!session || typeof session !== 'object') return false;
    const state = session as PuzzleState;
    if (!isDifficultyId(state.difficultyId)) return false;
    if (key !== sessionKey(state.puzzleId, state.difficultyId)) return false;
    return isPuzzleState(state);
  });
}

function isPuzzleState(value: unknown): value is PuzzleState {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as Partial<PuzzleState>;
  if (!isDifficultyId(candidate.difficultyId)) return false;
  const difficulty = getDifficulty(candidate.difficultyId);
  const cols =
    Number.isInteger(candidate.cols) && candidate.cols! > 0
      ? candidate.cols!
      : difficulty.cols;
  const rows =
    Number.isInteger(candidate.rows) && candidate.rows! > 0
      ? candidate.rows!
      : difficulty.rows;
  const total = cols * rows;
  if (total !== pieceCount(difficulty)) return false;
  if (typeof candidate.puzzleId !== 'string' || !candidate.puzzleId) return false;
  if (!Array.isArray(candidate.pieces) || candidate.pieces.length !== total) {
    return false;
  }
  candidate.cols = cols;
  candidate.rows = rows;

  const seenIds = new Set<number>();
  const seenSlots = new Set<number>();
  const seenTargets = new Set<number>();

  for (const piece of candidate.pieces) {
    if (
      !piece ||
      !Number.isInteger(piece.id) ||
      piece.id < 0 ||
      piece.id >= total ||
      !Number.isInteger(piece.targetSlot) ||
      piece.targetSlot < 0 ||
      piece.targetSlot >= total ||
      !['bin', 'board', 'saved'].includes(piece.zone)
    ) {
      return false;
    }
    if (seenIds.has(piece.id) || seenTargets.has(piece.targetSlot)) return false;
    seenIds.add(piece.id);
    seenTargets.add(piece.targetSlot);

    if (piece.zone === 'board') {
      if (
        !Number.isInteger(piece.slot) ||
        piece.slot! < 0 ||
        piece.slot! >= total ||
        seenSlots.has(piece.slot!)
      ) {
        return false;
      }
      seenSlots.add(piece.slot!);
    } else if (piece.slot !== null) {
      return false;
    }
  }

  return seenIds.size === total;
}
