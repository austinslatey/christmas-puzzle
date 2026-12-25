export type DifficultyId = 'beginner' | 'average' | 'expert' | 'ms-claus';

export type Difficulty = {
  id: DifficultyId;
  label: string;
  cols: number;
  rows: number;
  blurb: string;
};

export const DIFFICULTIES: Difficulty[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    cols: 3,
    rows: 2,
    blurb: 'A gentle start with a handful of pieces.',
  },
  {
    id: 'average',
    label: 'Average',
    cols: 4,
    rows: 3,
    blurb: 'A cozy challenge that still feels like a gift.',
  },
  {
    id: 'expert',
    label: 'Expert',
    cols: 6,
    rows: 4,
    blurb: 'A quieter evening with more of the picture to find.',
  },
  {
    id: 'ms-claus',
    label: 'Mrs. Claus',
    cols: 8,
    rows: 6,
    blurb: 'The workshop special — every last piece.',
  },
];

export function getDifficulty(id: DifficultyId): Difficulty {
  const match = DIFFICULTIES.find((item) => item.id === id);
  if (!match) {
    throw new Error(`Unknown difficulty: ${id}`);
  }
  return match;
}

export function pieceCount(difficulty: Difficulty): number {
  return difficulty.cols * difficulty.rows;
}

export function gridForImage(
  difficulty: Difficulty,
  width: number,
  height: number,
): { cols: number; rows: number } {
  if (height > width) {
    return { cols: difficulty.rows, rows: difficulty.cols };
  }
  return { cols: difficulty.cols, rows: difficulty.rows };
}

export function isDifficultyId(value: unknown): value is DifficultyId {
  return DIFFICULTIES.some((item) => item.id === value);
}
