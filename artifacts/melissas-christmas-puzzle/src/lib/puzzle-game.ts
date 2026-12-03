export type PieceZone = "bin" | "board" | "saved";

export type PuzzlePiece = {
  id: number;
  targetSlot: number;
  zone: PieceZone;
  slot: number | null;
};

export type PuzzleState = {
  pieces: PuzzlePiece[];
  imageData: string | null;
};

export const PUZZLE_COLS = 4;
export const PUZZLE_ROWS = 3;
export const TOTAL_PIECES = PUZZLE_COLS * PUZZLE_ROWS;

const STORAGE_KEY = "melissa-christmas-puzzle-v1";

export function createInitialState(): PuzzleState {
  const pieces = Array.from({ length: TOTAL_PIECES }, (_, id) => ({
    id,
    targetSlot: id,
    zone: "bin" as const,
    slot: null,
  }));

  for (let index = pieces.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pieces[index], pieces[swapIndex]] = [pieces[swapIndex], pieces[index]];
  }

  return { pieces, imageData: null };
}

export function loadSavedState(): PuzzleState {
  if (typeof window === "undefined") return createInitialState();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();

    const parsed: unknown = JSON.parse(raw);
    if (!isPuzzleState(parsed)) return createInitialState();
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function saveState(state: PuzzleState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function placePiece(
  state: PuzzleState,
  pieceId: number,
  slot: number,
): PuzzleState {
  if (slot < 0 || slot >= TOTAL_PIECES) return state;

  const movingPiece = state.pieces.find((piece) => piece.id === pieceId);
  if (!movingPiece) return state;

  const occupyingPiece = state.pieces.find(
    (piece) => piece.zone === "board" && piece.slot === slot,
  );
  if (occupyingPiece?.id === pieceId) return state;

  const nextPieces = state.pieces.map((piece) => {
    if (piece.id === pieceId) {
      return { ...piece, zone: "board" as const, slot };
    }

    if (occupyingPiece?.id === piece.id) {
      if (movingPiece.zone === "board" && movingPiece.slot !== null) {
        return { ...piece, zone: "board" as const, slot: movingPiece.slot };
      }
      return { ...piece, zone: "bin" as const, slot: null };
    }

    return piece;
  });

  return { ...state, pieces: nextPieces };
}

export function movePieceToZone(
  state: PuzzleState,
  pieceId: number,
  zone: "bin" | "saved",
): PuzzleState {
  return {
    ...state,
    pieces: state.pieces.map((piece) =>
      piece.id === pieceId ? { ...piece, zone, slot: null } : piece,
    ),
  };
}

export async function compressPhotoFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose an image file to use for the puzzle.");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("That photo is very large. Please choose one under 25 MB.");
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const maxSide = 1200;
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare that photo.");

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch (error) {
    if (error instanceof Error && error.message) throw error;
    throw new Error("That photo could not be opened. Try a different image.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function isPuzzleState(value: unknown): value is PuzzleState {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<PuzzleState>;
  if (!Array.isArray(candidate.pieces) || candidate.pieces.length !== TOTAL_PIECES) {
    return false;
  }
  if (candidate.imageData !== null && typeof candidate.imageData !== "string") {
    return false;
  }

  const seenIds = new Set<number>();
  const seenSlots = new Set<number>();

  for (const piece of candidate.pieces) {
    if (
      !piece ||
      !Number.isInteger(piece.id) ||
      piece.id < 0 ||
      piece.id >= TOTAL_PIECES ||
      !Number.isInteger(piece.targetSlot) ||
      piece.targetSlot < 0 ||
      piece.targetSlot >= TOTAL_PIECES ||
      !["bin", "board", "saved"].includes(piece.zone)
    ) {
      return false;
    }
    if (seenIds.has(piece.id)) return false;
    seenIds.add(piece.id);

    if (piece.zone === "board") {
      if (
        !Number.isInteger(piece.slot) ||
        piece.slot! < 0 ||
        piece.slot! >= TOTAL_PIECES ||
        seenSlots.has(piece.slot!)
      ) {
        return false;
      }
      seenSlots.add(piece.slot!);
    } else if (piece.slot !== null) {
      return false;
    }
  }

  return seenIds.size === TOTAL_PIECES;
}
