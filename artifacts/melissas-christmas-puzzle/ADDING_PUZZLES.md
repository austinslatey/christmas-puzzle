# Adding puzzles

The puzzle list lives in `src/lib/puzzle-catalog.ts`.

1. Put the picture in `public/assets/`.
2. Add an entry to `PUZZLE_CATALOG` with a unique `id`, `title`, `subtitle`, `image` path, `alt` text, `group` (`family` or `holiday`), and the picture's pixel `width` and `height`.
3. Refresh the app. The new picture appears in the puzzle picker for every difficulty.

Family photos are listed first. Portrait, landscape, and square pictures all work: the board keeps each photo's real proportions so faces are never stretched.

Difficulty is separate from the catalog. Piece counts are set in `src/lib/difficulties.ts`. Portrait photos automatically swap the grid so pieces stay closer to square.
