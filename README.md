# Melissa's Christmas Puzzle

A Christmas gift web app for Mom: pick a difficulty, choose a family photo or holiday picture, and tap pieces into place.

**Live demo:** [https://christmaspuzzlegift.onrender.com](https://christmaspuzzlegift.onrender.com)

## Screenshots

### Holiday landing

The greeting screen welcomes Mom and asks her to pick a difficulty.

![Holiday landing screen with Merry Christmas Mom and the difficulty selector](docs/screenshots/landing.png)

### Puzzle selection

Family photos appear first. Visit with Santa, Holiday Smiles, Christmas Portrait, and Banquet Celebration lead the list.

![Puzzle selection popup showing the four featured family photos first](docs/screenshots/puzzle-picker.png)

### Desktop gameplay

On a wide screen, the board sits beside the piece bin and picture preview.

![Desktop puzzle gameplay for Banquet Celebration](docs/screenshots/desktop-gameplay.png)

### Mobile piece tray

On a phone, the board stays large. Pieces sit in a single-row tray at the bottom; Browse all opens a sheet, and selecting a piece collapses the tray so the board is easy to tap.

![Mobile puzzle play with the bottom piece tray](docs/screenshots/mobile-piece-tray.png)

## Features

- Holiday landing screen with a **Merry Christmas Mom** greeting
- Four difficulty levels:
  - Beginner — 6 pieces
  - Average — 12 pieces
  - Expert — 24 pieces
  - Mrs. Claus — 48 pieces
- 12 personal family photo puzzles, plus holiday illustrations
- Puzzle board that keeps each picture's real aspect ratio, including portrait, landscape, and square photos
- Tap-friendly mobile play: a large board, a slim piece tray, and a compact selected-piece bar
- Optional custom photo upload
- Progress saved in the browser so a puzzle can be continued later

## Tech stack

- pnpm workspaces
- React and TypeScript
- Vite
- Tailwind CSS
- Lucide icons

The playable app lives in [`artifacts/melissas-christmas-puzzle`](artifacts/melissas-christmas-puzzle).

## Local development

Install dependencies from the repository root:

```bash
pnpm install
```

Start the puzzle app:

```bash
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/melissas-christmas-puzzle run dev
```

Then open [http://localhost:3000](http://localhost:3000).

`PORT` and `BASE_PATH` are required by the Vite config.

## Production build

Typecheck and build the puzzle app:

```bash
pnpm --filter @workspace/melissas-christmas-puzzle run typecheck
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/melissas-christmas-puzzle run build
```

Preview the production build:

```bash
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/melissas-christmas-puzzle run serve
```

The static files are written to `artifacts/melissas-christmas-puzzle/dist/public`.

## Adding more puzzles

Drop a new picture into the app and add it to the catalog. Step-by-step instructions are in [`artifacts/melissas-christmas-puzzle/ADDING_PUZZLES.md`](artifacts/melissas-christmas-puzzle/ADDING_PUZZLES.md).
